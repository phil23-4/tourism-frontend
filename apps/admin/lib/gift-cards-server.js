// Server-side gift-card and gift-card-exception operations for the admin BFF.
//
// The API mounts these routes under /v1/admin/gift-cards and
// /v1/admin/gift-card-orders (exception endpoints). Every response is wrapped
// in `{ status: 'success', ... }`:
//   list gift cards     -> { giftCards: { results, page, limit, totalPages, totalResults } }
//   gift card detail    -> { giftCard, transactions }
//   issue / update/void -> { giftCard }
//   list exceptions     -> { exceptions: { results, page, limit, totalPages, totalResults } }
//   resolve exception   -> { exception }
// Full documents go through Mongoose's toJSON plugin, which removes
// createdAt/updatedAt and rewrites _id -> id. normalizeGiftCardIds applies the
// same shape defensively (including populated actor/issuedBy/booking objects)
// and strips __v so the UI never has to care which form the API returned.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  isGiftCardObjectId,
  validateGiftCardExceptionListQuery,
  validateGiftCardExceptionResolveInput,
  validateGiftCardIssueInput,
  validateGiftCardListQuery,
  validateGiftCardUpdateInput,
  validateGiftCardVoidInput,
} from './gift-cards.js';

export const GIFT_CARDS_API = '/v1/admin/gift-cards';
export const GIFT_CARD_EXCEPTIONS_API =
  '/v1/admin/gift-card-orders/exceptions';

const UNEXPECTED = Object.freeze({
  list: 'The API returned an unexpected gift card list response.',
  detail: 'The API returned an unexpected gift card detail response.',
  giftCard: 'The API returned an unexpected gift card response.',
  exceptionList:
    'The API returned an unexpected gift card exception list response.',
  exception: 'The API returned an unexpected gift card exception response.',
});

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(
    firstError(errors),
    400,
    'VALIDATION_ERROR',
    errors
  );
}

function assertGiftCardId(giftCardId) {
  if (!isGiftCardObjectId(giftCardId)) {
    throw new AdminBffError('Invalid gift card id', 400);
  }

  return giftCardId;
}

function assertExceptionId(exceptionId) {
  if (!isGiftCardObjectId(exceptionId)) {
    throw new AdminBffError('Invalid gift card exception id', 400);
  }

  return exceptionId;
}

// Converts Mongoose `_id` fields (including populated issuedBy/actor/booking
// objects) to `id` and strips `__v`.
export function normalizeGiftCardIds(value) {
  if (Array.isArray(value)) return value.map(normalizeGiftCardIds);
  if (!value || typeof value !== 'object') return value;
  if (value instanceof Date) return value;

  const result = {};

  for (const [key, child] of Object.entries(value)) {
    if (key === '__v') continue;

    if (key === '_id') {
      if (result.id === undefined) result.id = String(child);
      continue;
    }

    result[key] = normalizeGiftCardIds(child);
  }

  return result;
}

function pageFromData(data, key, fallback, message) {
  const pageData = data?.[key];

  if (!pageData || !Array.isArray(pageData.results)) {
    throw new AdminBffError(message, 502);
  }

  const results = pageData.results.map((raw) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new AdminBffError(message, 502);
    }

    const normalized = normalizeGiftCardIds(raw);
    if (!normalized.id) throw new AdminBffError(message, 502);
    return normalized;
  });

  return {
    [key]: results,
    page: Number(pageData.page) || fallback.page,
    limit: Number(pageData.limit) || fallback.limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

function giftCardFromData(data, message = UNEXPECTED.giftCard) {
  const raw = data?.giftCard;

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new AdminBffError(message, 502);
  }

  const giftCard = normalizeGiftCardIds(raw);
  if (!giftCard.id) throw new AdminBffError(message, 502);
  return giftCard;
}

function detailFromData(data) {
  const giftCard = giftCardFromData(data, UNEXPECTED.detail);

  if (!Array.isArray(data?.transactions)) {
    throw new AdminBffError(UNEXPECTED.detail, 502);
  }

  const transactions = data.transactions.map((raw) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new AdminBffError(UNEXPECTED.detail, 502);
    }

    const transaction = normalizeGiftCardIds(raw);
    if (!transaction.id) throw new AdminBffError(UNEXPECTED.detail, 502);
    return transaction;
  });

  return { giftCard, transactions };
}

function exceptionFromData(data) {
  const raw = data?.exception;

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new AdminBffError(UNEXPECTED.exception, 502);
  }

  const exception = normalizeGiftCardIds(raw);
  if (!exception.id) throw new AdminBffError(UNEXPECTED.exception, 502);
  return exception;
}

export function buildGiftCardListPath(value) {
  const params = new URLSearchParams({
    page: String(value.page),
    limit: String(value.limit),
  });

  if (value.status) params.set('status', value.status);
  if (value.currency) params.set('currency', value.currency);
  if (value.search) params.set('search', value.search);

  return `${GIFT_CARDS_API}?${params.toString()}`;
}

export function buildGiftCardExceptionListPath(value) {
  const params = new URLSearchParams({
    page: String(value.page),
    limit: String(value.limit),
  });

  if (value.status) params.set('status', value.status);
  if (value.order) params.set('order', value.order);

  return `${GIFT_CARD_EXCEPTIONS_API}?${params.toString()}`;
}

export async function listAdminGiftCards(session, input = {}) {
  const validation = validateGiftCardListQuery(input);
  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit } = validation.value;
  const data = await callAdminApi(
    session,
    buildGiftCardListPath(validation.value)
  );

  return pageFromData(data, 'giftCards', { page, limit }, UNEXPECTED.list);
}

export async function getAdminGiftCard(session, giftCardId) {
  assertGiftCardId(giftCardId);
  const data = await callAdminApi(session, `${GIFT_CARDS_API}/${giftCardId}`);

  return detailFromData(data);
}

export async function issueAdminGiftCard(session, input = {}) {
  const validation = validateGiftCardIssueInput(input);
  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, GIFT_CARDS_API, {
    method: 'POST',
    body: validation.value,
    headers: { 'Idempotency-Key': randomUUID() },
  });

  return giftCardFromData(data);
}

export async function updateAdminGiftCard(session, giftCardId, input = {}) {
  assertGiftCardId(giftCardId);

  const validation = validateGiftCardUpdateInput(input);
  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, `${GIFT_CARDS_API}/${giftCardId}`, {
    method: 'PATCH',
    body: validation.value,
    headers: { 'Idempotency-Key': randomUUID() },
  });

  return giftCardFromData(data);
}

export async function voidAdminGiftCard(session, giftCardId, input = {}) {
  assertGiftCardId(giftCardId);

  const validation = validateGiftCardVoidInput(input);
  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${GIFT_CARDS_API}/${giftCardId}/void`,
    {
      method: 'POST',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return giftCardFromData(data);
}

export async function listAdminGiftCardExceptions(session, input = {}) {
  const validation = validateGiftCardExceptionListQuery(input);
  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit } = validation.value;
  const data = await callAdminApi(
    session,
    buildGiftCardExceptionListPath(validation.value)
  );

  return pageFromData(
    data,
    'exceptions',
    { page, limit },
    UNEXPECTED.exceptionList
  );
}

export async function resolveAdminGiftCardException(
  session,
  exceptionId,
  input = {}
) {
  assertExceptionId(exceptionId);

  const validation = validateGiftCardExceptionResolveInput(input);
  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${GIFT_CARD_EXCEPTIONS_API}/${exceptionId}/resolve`,
    {
      method: 'POST',
      body: validation.value,
      // The API does not attach its idempotency middleware to this route, but
      // resolving an already-resolved exception is a no-op there. Sending the
      // key keeps every admin mutation shaped the same way.
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return exceptionFromData(data);
}
