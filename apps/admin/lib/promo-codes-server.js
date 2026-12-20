// Server-side promotion-code operations for the admin BFF routes.
//
// The API owns promotion-code persistence, uniqueness and redemption. These
// wrappers validate ids and inputs locally, forward only fields the API
// understands, attach an Idempotency-Key to every state-changing call, and
// unwrap the API's `{ status: 'success', ... }` envelopes defensively.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  buildPromoCodeListQuery,
  isPromoCodeId,
  normalizePromoCode,
  validatePromoCodeForm,
  validatePromoCodeListQuery,
  validatePromoCodeUpdate,
} from './promo-codes.js';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function invalidPromoCodeId() {
  return new AdminBffError(
    'Invalid promotion code id',
    400,
    'VALIDATION_ERROR',
    { promoCodeId: 'Invalid promotion code id' }
  );
}

function assertSuccessEnvelope(data, message) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AdminBffError(message, 502);
  }

  if (data.status !== 'success') {
    throw new AdminBffError(message, 502);
  }

  return data;
}

function promoCodeEntity(data, message) {
  const payload = assertSuccessEnvelope(data, message);
  const promoCode = payload.promoCode;

  if (!promoCode || typeof promoCode !== 'object' || Array.isArray(promoCode)) {
    throw new AdminBffError(message, 502);
  }

  return normalizePromoCode(promoCode);
}

export async function listAdminPromoCodes(session, input = {}) {
  const validation = validatePromoCodeListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit } = validation.value;
  const data = await callAdminApi(
    session,
    `/v1/admin/promo-codes?${buildPromoCodeListQuery(validation.value)}`
  );
  const message = 'The API returned an unexpected promotion code list response.';
  const payload = assertSuccessEnvelope(data, message);
  const pageData = payload.promoCodes;

  if (
    !pageData ||
    typeof pageData !== 'object' ||
    Array.isArray(pageData) ||
    !Array.isArray(pageData.results) ||
    pageData.results.some(
      (entry) => !entry || typeof entry !== 'object' || Array.isArray(entry)
    )
  ) {
    throw new AdminBffError(message, 502);
  }

  return {
    promoCodes: pageData.results.map((entry) => normalizePromoCode(entry)),
    page: Math.max(1, Number(pageData.page) || page),
    limit: Math.max(1, Number(pageData.limit) || limit),
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminPromoCode(session, promoCodeId) {
  if (!isPromoCodeId(promoCodeId)) throw invalidPromoCodeId();

  const data = await callAdminApi(
    session,
    `/v1/admin/promo-codes/${promoCodeId}`
  );

  return promoCodeEntity(
    data,
    'The API returned an unexpected promotion code response.'
  );
}

export async function createAdminPromoCode(session, input = {}) {
  const validation = validatePromoCodeForm(input, { mode: 'create' });

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, '/v1/admin/promo-codes', {
    method: 'POST',
    body: validation.value,
    headers: { 'Idempotency-Key': randomUUID() },
  });

  return promoCodeEntity(
    data,
    'The API returned an unexpected promotion code response.'
  );
}

export async function updateAdminPromoCode(session, promoCodeId, input = {}) {
  if (!isPromoCodeId(promoCodeId)) throw invalidPromoCodeId();

  const validation = validatePromoCodeUpdate(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `/v1/admin/promo-codes/${promoCodeId}`,
    {
      method: 'PATCH',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return promoCodeEntity(
    data,
    'The API returned an unexpected promotion code response.'
  );
}

export async function deactivateAdminPromoCode(session, promoCodeId) {
  if (!isPromoCodeId(promoCodeId)) throw invalidPromoCodeId();

  const data = await callAdminApi(
    session,
    `/v1/admin/promo-codes/${promoCodeId}/deactivate`,
    {
      method: 'POST',
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return promoCodeEntity(
    data,
    'The API returned an unexpected promotion code response.'
  );
}
