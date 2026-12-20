// Traveller invoice helpers shared by the account BFF routes and the UI.
//
// The API owns invoice snapshots, credit notes and share-link tokens. These
// helpers only validate what we forward, describe link state and build the
// public URL from an origin the browser already trusts.

import { isObjectId } from './ids.js';

export const INVOICE_STATUSES = Object.freeze([
  'issued',
  'partially_credited',
  'credited',
  'paid',
  'void',
]);

export const INVOICE_CURRENCIES = Object.freeze(['USD', 'ZiG']);

export const INVOICE_STATUS_LABELS = Object.freeze({
  issued: 'Issued',
  partially_credited: 'Partially credited',
  credited: 'Credited',
  paid: 'Paid',
  void: 'Void',
});

export const INVOICE_LIST_DEFAULT_LIMIT = 10;
export const INVOICE_LIST_MAX_LIMIT = 100;

export const DEFAULT_SHARE_EXPIRY_DAYS = 30;
export const MAX_SHARE_EXPIRY_DAYS = 90;
export const SHARE_TOKEN_MAX_LENGTH = 256;

// Mirrors the API idempotency middleware so a malformed key fails locally.
export const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;

function firstValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function invoiceStatusLabel(status) {
  return INVOICE_STATUS_LABELS[status] || status || 'Invoice';
}

export function validateInvoiceListQuery(query = {}) {
  const raw = isPlainObject(query) ? query : {};
  const errors = {};
  const value = {};

  const statusValue = firstValue(raw.status);
  if (statusValue !== undefined && statusValue !== null && statusValue !== '') {
    const status = typeof statusValue === 'string' ? statusValue.trim() : '';
    if (!INVOICE_STATUSES.includes(status)) {
      errors.status = 'Choose a valid invoice status.';
    } else {
      value.status = status;
    }
  }

  const currencyValue = firstValue(raw.currency);
  if (
    currencyValue !== undefined &&
    currencyValue !== null &&
    currencyValue !== ''
  ) {
    const currency =
      typeof currencyValue === 'string' ? currencyValue.trim() : '';
    if (!INVOICE_CURRENCIES.includes(currency)) {
      errors.currency = 'Choose USD or ZiG.';
    } else {
      value.currency = currency;
    }
  }

  const pageValue = firstValue(raw.page);
  if (pageValue !== undefined && pageValue !== null && pageValue !== '') {
    const page = Number(pageValue);
    if (!Number.isInteger(page) || page < 1) {
      errors.page = 'Page must be a whole number of at least 1.';
    } else {
      value.page = page;
    }
  }

  const limitValue = firstValue(raw.limit);
  if (limitValue !== undefined && limitValue !== null && limitValue !== '') {
    const limit = Number(limitValue);
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > INVOICE_LIST_MAX_LIMIT
    ) {
      errors.limit = `Limit must be between 1 and ${INVOICE_LIST_MAX_LIMIT}.`;
    } else {
      value.limit = limit;
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function filterInvoiceQuery(value = {}) {
  const params = new URLSearchParams();
  for (const key of ['status', 'currency', 'page', 'limit']) {
    if (value[key] !== undefined && value[key] !== null && value[key] !== '') {
      params.set(key, String(value[key]));
    }
  }
  const search = params.toString();
  return search ? `?${search}` : '';
}

export function validateShareLinkInput(input = {}) {
  if (!isPlainObject(input)) {
    return {
      valid: false,
      errors: { form: 'Invalid share link request.' },
      value: {},
    };
  }

  const errors = {};
  const value = {};
  const raw = input.expiresInDays;

  if (raw === undefined || raw === null || raw === '') {
    value.expiresInDays = DEFAULT_SHARE_EXPIRY_DAYS;
  } else {
    const days =
      typeof raw === 'number'
        ? raw
        : typeof raw === 'string' && raw.trim() !== ''
          ? Number(raw)
          : NaN;
    if (
      !Number.isInteger(days) ||
      days < 1 ||
      days > MAX_SHARE_EXPIRY_DAYS
    ) {
      errors.expiresInDays = `Choose a number of days between 1 and ${MAX_SHARE_EXPIRY_DAYS}.`;
    } else {
      value.expiresInDays = days;
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function normalizeShareToken(token) {
  if (typeof token !== 'string') return '';
  const trimmed = token.trim();
  if (!trimmed || trimmed.length > SHARE_TOKEN_MAX_LENGTH) return '';
  return trimmed;
}

export function isValidShareToken(token) {
  return Boolean(normalizeShareToken(token));
}

export function isValidInvoiceId(value) {
  return isObjectId(value);
}

// The list and create responses both carry `active`; revoked always wins so a
// revoked-but-unexpired link is never described as merely expired.
export function shareLinkState(link) {
  if (!link) return 'expired';
  if (link.revokedAt) return 'revoked';
  return link.active ? 'active' : 'expired';
}

export function buildPublicInvoicePath(token) {
  return `/invoice/${encodeURIComponent(String(token || ''))}`;
}

export function buildPublicInvoiceUrl(token, origin) {
  const base = typeof origin === 'string' ? origin.replace(/\/+$/, '') : '';
  return `${base}${buildPublicInvoicePath(token)}`;
}

// `crypto.randomUUID` exists in modern browsers and Node 24. The fallback is
// only an idempotency key (never a secret) for older or restricted contexts.
export function createIdempotencyKey(cryptoObject = globalThis.crypto) {
  if (cryptoObject && typeof cryptoObject.randomUUID === 'function') {
    return cryptoObject.randomUUID();
  }

  const random = Math.random().toString(36).slice(2, 12);
  return `invoice-${Date.now().toString(36)}-${random}`;
}

export function readIdempotencyKeyHeader(headers) {
  if (!headers || typeof headers !== 'object') {
    return { present: false, valid: true, value: '' };
  }

  let raw = headers['idempotency-key'];
  if (Array.isArray(raw)) raw = raw[0];
  if (raw === undefined || raw === null) {
    return { present: false, valid: true, value: '' };
  }

  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!IDEMPOTENCY_KEY_PATTERN.test(value)) {
    return { present: true, valid: false, value: '' };
  }
  return { present: true, valid: true, value };
}

// The API already removes these fields for the public view. Strip them again
// on the BFF boundary so a future API change cannot leak them by accident.
export function redactPublicInvoice(invoice) {
  if (!isPlainObject(invoice)) return null;
  const { id, booking, billingEmail, ...rest } = invoice;
  return rest;
}

export function formatInvoiceDate(value, { time = false } = {}) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  try {
    return date.toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(time ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
  } catch (error) {
    return '';
  }
}
