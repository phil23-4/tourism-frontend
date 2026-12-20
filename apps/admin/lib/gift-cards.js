// Gift-card helpers shared by the admin BFF and browser UI.
//
// The API mounts admin gift cards at /v1/admin/gift-cards and the public
// gift-card order exception queue at /v1/admin/gift-card-orders/exceptions.
// Both require the granular `giftcards.manage` permission. These helpers
// mirror the API's validation rules (giftCard.validation.js and
// giftCardOrderAdmin.validation.js) so the console can reject bad input early
// and present gift-card state consistently.
//
// Note: Mongoose's toJSON plugin removes createdAt/updatedAt from gift-card
// documents and rewrites _id to id. Never assume a timestamp exists — render
// missing dates as an em dash via formatGiftCardDateTime().

import { formatFinanceDateTime } from './finance.js';

export const GIFT_CARD_PAGE_SIZE = 25;
export const GIFT_CARD_MAX_PAGE_SIZE = 100;

export const GIFT_CARD_CURRENCIES = Object.freeze(['USD', 'ZiG']);

export const GIFT_CARD_STATUSES = Object.freeze([
  'active',
  'depleted',
  'void',
  'expired',
]);

export const GIFT_CARD_STATUS_LABELS = Object.freeze({
  active: 'Active',
  depleted: 'Depleted',
  void: 'Void',
  expired: 'Expired',
});

export const GIFT_CARD_STATUS_TONES = Object.freeze({
  active: 'positive',
  depleted: 'neutral',
  void: 'danger',
  expired: 'warning',
});

export const GIFT_CARD_TRANSACTION_TYPES = Object.freeze([
  'issue',
  'redeem',
  'refund',
  'void',
  'adjustment',
]);

export const GIFT_CARD_TRANSACTION_TYPE_LABELS = Object.freeze({
  issue: 'Issue',
  redeem: 'Redemption',
  refund: 'Refund',
  void: 'Void',
  adjustment: 'Adjustment',
});

export const GIFT_CARD_TRANSACTION_TYPE_TONES = Object.freeze({
  issue: 'positive',
  redeem: 'neutral',
  refund: 'warning',
  void: 'danger',
  adjustment: 'neutral',
});

export const GIFT_CARD_EXCEPTION_STATUSES = Object.freeze(['open', 'resolved']);

export const GIFT_CARD_EXCEPTION_STATUS_LABELS = Object.freeze({
  open: 'Open',
  resolved: 'Resolved',
});

export const GIFT_CARD_EXCEPTION_STATUS_TONES = Object.freeze({
  open: 'warning',
  resolved: 'positive',
});

export const GIFT_CARD_EXCEPTION_KINDS = Object.freeze([
  'refund',
  'chargeback',
]);

export const GIFT_CARD_EXCEPTION_KIND_LABELS = Object.freeze({
  refund: 'Refund',
  chargeback: 'Chargeback',
});

export const GIFT_CARD_EXCEPTION_KIND_TONES = Object.freeze({
  refund: 'warning',
  chargeback: 'danger',
});

export const GIFT_CARD_PROVIDER_LABELS = Object.freeze({
  stripe: 'Stripe',
  paynow: 'Paynow',
});

export const GIFT_CARD_CODE_MIN_LENGTH = 4;
export const GIFT_CARD_CODE_MAX_LENGTH = 60;
export const GIFT_CARD_CODE_PATTERN = /^[A-Za-z0-9_-]{4,60}$/;
export const GIFT_CARD_NAME_MAX_LENGTH = 200;
export const GIFT_CARD_EMAIL_MAX_LENGTH = 254;
export const GIFT_CARD_SEARCH_MAX_LENGTH = 200;
export const GIFT_CARD_VOID_REASON_MAX_LENGTH = 500;
export const GIFT_CARD_RESOLUTION_MAX_LENGTH = 1000;

export const EMPTY_GIFT_CARD_FILTERS = Object.freeze({
  status: '',
  currency: '',
  search: '',
});

export const EMPTY_GIFT_CARD_EXCEPTION_FILTERS = Object.freeze({
  status: '',
  order: '',
});

// Operator-facing copy for the API's gift-card error codes. `error.message`
// is preferred when the API supplied one, so these fill the gaps and keep
// errors actionable after a 502 from the BFF.
export const GIFT_CARD_ERROR_MESSAGES = Object.freeze({
  GIFT_CARD_NOT_FOUND:
    'We could not find that gift card. It may have been removed.',
  GIFT_CARD_DUPLICATE:
    'That gift card code is already in use. Choose a different code.',
  GIFT_CARD_VOID:
    'This gift card is void. It cannot be edited or voided again.',
  GIFT_CARD_INVALID: 'Check the gift card details and try again.',
  GIFT_CARD_EXCEPTION_NOT_FOUND:
    'We could not find that gift card exception. It may have been removed.',
  GIFT_CARD_BALANCE_CHANGED:
    'The gift card balance changed while you were working. Reload the gift card and try again.',
  VALIDATION_ERROR: 'Check the highlighted fields and try again.',
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function isGiftCardObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

export function giftCardStatusLabel(status) {
  return GIFT_CARD_STATUS_LABELS[status] || status || 'Gift card';
}

export function giftCardStatusTone(status) {
  return GIFT_CARD_STATUS_TONES[status] || 'neutral';
}

export function giftCardTransactionTypeLabel(type) {
  return GIFT_CARD_TRANSACTION_TYPE_LABELS[type] || type || 'Transaction';
}

export function giftCardTransactionTypeTone(type) {
  return GIFT_CARD_TRANSACTION_TYPE_TONES[type] || 'neutral';
}

export function giftCardExceptionStatusLabel(status) {
  return GIFT_CARD_EXCEPTION_STATUS_LABELS[status] || status || 'Exception';
}

export function giftCardExceptionStatusTone(status) {
  return GIFT_CARD_EXCEPTION_STATUS_TONES[status] || 'neutral';
}

export function giftCardExceptionKindLabel(kind) {
  return GIFT_CARD_EXCEPTION_KIND_LABELS[kind] || kind || 'Reversal';
}

export function giftCardExceptionKindTone(kind) {
  return GIFT_CARD_EXCEPTION_KIND_TONES[kind] || 'neutral';
}

export function giftCardProviderLabel(provider) {
  return GIFT_CARD_PROVIDER_LABELS[provider] || provider || 'Unknown provider';
}

// Normalizes an ObjectId reference that may arrive as a bare id string or as
// a populated object (with either `id` or `_id`). Gift-card order references
// are IDs only — there is no admin order list/detail API to link to.
export function giftCardReferenceId(value) {
  if (typeof value === 'string') return value.trim();
  if (!isPlainObject(value)) return '';
  if (typeof value.id === 'string') return value.id;
  if (typeof value._id === 'string') return value._id;
  return '';
}

export function giftCardUserLabel(user) {
  if (typeof user === 'string') return user || '—';
  if (!isPlainObject(user)) return '—';

  const username =
    typeof user.username === 'string' ? user.username.trim() : '';
  const email = typeof user.email === 'string' ? user.email.trim() : '';

  return username || email || '—';
}

export function giftCardRecipientLabel(giftCard) {
  const name =
    typeof giftCard?.recipientName === 'string'
      ? giftCard.recipientName.trim()
      : '';
  const email =
    typeof giftCard?.recipientEmail === 'string'
      ? giftCard.recipientEmail.trim()
      : '';

  return name || email || 'No recipient';
}

export function giftCardPurchaserLabel(giftCard) {
  const name =
    typeof giftCard?.purchaserName === 'string'
      ? giftCard.purchaserName.trim()
      : '';
  const email =
    typeof giftCard?.purchaserEmail === 'string'
      ? giftCard.purchaserEmail.trim()
      : '';

  return name || email || '—';
}

// The API rejects edits and voids once a card is void. Any other state
// (including depleted and expired) may still be edited or voided.
export function canEditGiftCard(giftCard) {
  return Boolean(giftCard) && giftCard.status !== 'void';
}

export function canVoidGiftCard(giftCard) {
  return Boolean(giftCard) && giftCard.status !== 'void';
}

export function formatGiftCardDateTime(value) {
  return formatFinanceDateTime(value) || '—';
}

// Converts an ISO timestamp into the value a datetime-local input expects,
// using the operator's local time zone. Returns '' for missing/invalid dates.
export function giftCardDateTimeLocalValue(value) {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const pad = (part) => String(part).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Converts a datetime-local input value to ISO. Returns '' for blank/invalid
// input so callers can decide whether that means "clear" or "field error".
export function giftCardDateTimeLocalToIso(value) {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toISOString();
}

export function giftCardErrorMessage(
  error,
  fallback = 'We could not complete that gift card request. Please try again.'
) {
  const code =
    typeof error === 'string' ? error : error?.errorCode || error?.code;

  if (code && GIFT_CARD_ERROR_MESSAGES[code]) {
    return GIFT_CARD_ERROR_MESSAGES[code];
  }

  if (typeof error?.message === 'string' && error.message.trim()) {
    return error.message.trim();
  }

  return fallback;
}

export function parseGiftCardMetadata(value) {
  if (value === undefined) return { valid: true, value: undefined };
  if (value === null) return { valid: true, value: {} };

  let candidate = value;

  if (typeof candidate === 'string') {
    const text = candidate.trim();
    if (!text) return { valid: true, value: {} };

    try {
      candidate = JSON.parse(text);
    } catch (error) {
      return { valid: false, error: 'Metadata must be valid JSON' };
    }
  }

  if (!isPlainObject(candidate)) {
    return { valid: false, error: 'Metadata must be a JSON object' };
  }

  try {
    const serialized = JSON.stringify(candidate);
    if (serialized === undefined) {
      return { valid: false, error: 'Metadata must be a JSON object' };
    }
    return { valid: true, value: candidate };
  } catch (error) {
    return { valid: false, error: 'Metadata must be valid JSON' };
  }
}

// Serializes existing metadata for the edit textarea. Empty/absent metadata
// becomes a blank field and clears back to {} when saved.
export function giftCardMetadataText(metadata) {
  if (!isPlainObject(metadata) || Object.keys(metadata).length === 0) return '';
  return JSON.stringify(metadata, null, 2);
}

function readNullableText(raw, { maxLength, label, email = false }) {
  if (raw === undefined) return { present: false };
  if (raw === null) return { present: true, value: null };
  if (typeof raw !== 'string') {
    return { present: true, error: `${label} must be text` };
  }

  const text = raw.trim();
  if (!text) return { present: true, value: null };

  if (text.length > maxLength) {
    return {
      present: true,
      error: `${label} must be ${maxLength} characters or fewer`,
    };
  }

  if (email) {
    const lower = text.toLowerCase();
    if (!EMAIL_PATTERN.test(lower)) {
      return {
        present: true,
        error: `Enter a valid ${label.toLowerCase()} address`,
      };
    }
    return { present: true, value: lower };
  }

  return { present: true, value: text };
}

const CONTACT_NAME_FIELDS = Object.freeze([
  ['recipientName', 'Recipient name'],
  ['purchaserName', 'Purchaser name'],
]);

const CONTACT_EMAIL_FIELDS = Object.freeze([
  ['recipientEmail', 'Recipient email'],
  ['purchaserEmail', 'Purchaser email'],
]);

function applyContactFields(source, errors, value, { futureExpiry = true } = {}) {
  for (const [field, label] of CONTACT_NAME_FIELDS) {
    const result = readNullableText(source[field], {
      maxLength: GIFT_CARD_NAME_MAX_LENGTH,
      label,
    });
    if (!result.present) continue;
    if (result.error) errors[field] = result.error;
    else value[field] = result.value;
  }

  for (const [field, label] of CONTACT_EMAIL_FIELDS) {
    const result = readNullableText(source[field], {
      maxLength: GIFT_CARD_EMAIL_MAX_LENGTH,
      label,
      email: true,
    });
    if (!result.present) continue;
    if (result.error) errors[field] = result.error;
    else value[field] = result.value;
  }

  // `issuedTo` is an ObjectId reference. The API accepts null to clear it.
  if (source.issuedTo !== undefined) {
    if (source.issuedTo === null) {
      value.issuedTo = null;
    } else if (typeof source.issuedTo !== 'string') {
      errors.issuedTo = 'User id must be text';
    } else {
      const text = source.issuedTo.trim();
      if (!text) value.issuedTo = null;
      else if (!isGiftCardObjectId(text)) {
        errors.issuedTo = 'Enter a 24-character hex user id, or leave it blank';
      } else value.issuedTo = text;
    }
  }

  // `expiresAt` always becomes an ISO string (or null to clear it).
  if (source.expiresAt !== undefined) {
    if (source.expiresAt === null) {
      value.expiresAt = null;
    } else if (
      source.expiresAt instanceof Date ||
      typeof source.expiresAt === 'string'
    ) {
      const date =
        source.expiresAt instanceof Date
          ? source.expiresAt
          : new Date(source.expiresAt.trim());
      if (Number.isNaN(date.getTime())) {
        errors.expiresAt = 'Enter a valid expiry date and time';
      } else if (futureExpiry && date.getTime() <= Date.now()) {
        errors.expiresAt = 'Expiry must be in the future';
      } else {
        value.expiresAt = date.toISOString();
      }
    } else {
      errors.expiresAt = 'Enter a valid expiry date and time';
    }
  }

  if (source.metadata !== undefined) {
    const metadata = parseGiftCardMetadata(source.metadata);
    if (!metadata.valid) errors.metadata = metadata.error;
    else if (metadata.value !== undefined) value.metadata = metadata.value;
  }
}

export function validateGiftCardListQuery(input = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};
  const value = {};

  const status = normalizeText(firstQueryValue(source.status));
  if (status) {
    if (GIFT_CARD_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Choose a valid gift card status';
  }

  const currency = normalizeText(firstQueryValue(source.currency));
  if (currency) {
    if (GIFT_CARD_CURRENCIES.includes(currency)) value.currency = currency;
    else errors.currency = 'Choose USD or ZiG';
  }

  const search = normalizeText(firstQueryValue(source.search));
  if (search.length > GIFT_CARD_SEARCH_MAX_LENGTH) {
    errors.search = `Search must be ${GIFT_CARD_SEARCH_MAX_LENGTH} characters or fewer`;
  } else if (search) {
    value.search = search;
  }

  const rawPage = firstQueryValue(source.page);
  const page =
    rawPage === undefined || rawPage === null || rawPage === ''
      ? 1
      : Number(rawPage);
  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  } else {
    value.page = page;
  }

  const rawLimit = firstQueryValue(source.limit);
  const limit =
    rawLimit === undefined || rawLimit === null || rawLimit === ''
      ? GIFT_CARD_PAGE_SIZE
      : Number(rawLimit);
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > GIFT_CARD_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${GIFT_CARD_MAX_PAGE_SIZE} items per page`;
  } else {
    value.limit = limit;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateGiftCardIssueInput(input = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};
  const value = {};

  const rawAmount = source.amountMinor;
  const amount =
    typeof rawAmount === 'string' && rawAmount.trim() !== ''
      ? Number(rawAmount)
      : rawAmount;

  if (
    typeof amount !== 'number' ||
    !Number.isSafeInteger(amount) ||
    amount < 1
  ) {
    errors.amountMinor = 'Enter an amount of at least 1 minor unit';
  } else {
    value.amountMinor = amount;
  }

  const currency = normalizeText(source.currency);
  if (!GIFT_CARD_CURRENCIES.includes(currency)) {
    errors.currency = 'Choose USD or ZiG';
  } else {
    value.currency = currency;
  }

  if (source.code !== undefined && source.code !== null) {
    if (typeof source.code !== 'string') {
      errors.code = 'Code must be text';
    } else {
      const code = source.code.trim();
      if (code) {
        if (!GIFT_CARD_CODE_PATTERN.test(code)) {
          errors.code = `Code must be ${GIFT_CARD_CODE_MIN_LENGTH}–${GIFT_CARD_CODE_MAX_LENGTH} characters: letters, numbers, underscores or hyphens`;
        } else {
          // The API uppercases submitted codes before saving.
          value.code = code.toUpperCase();
        }
      }
    }
  }

  applyContactFields(source, errors, value);

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateGiftCardUpdateInput(input = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};
  const value = {};

  // Only the mutable contact/expiry/metadata fields are read. Amount,
  // currency, code and status are intentionally ignored so they can never be
  // smuggled through the BFF.
  // The API only enforces a future expiry when issuing, so edits may set a
  // past expiry (for example when correcting a record).
  applyContactFields(source, errors, value, { futureExpiry: false });

  if (Object.keys(value).length === 0 && Object.keys(errors).length === 0) {
    errors.form = 'Provide at least one field to update';
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateGiftCardVoidInput(input = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};
  const value = { reason: null };

  if (source.reason !== undefined && source.reason !== null) {
    if (typeof source.reason !== 'string') {
      errors.reason = 'Reason must be text';
    } else {
      const reason = source.reason.trim();
      if (reason.length > GIFT_CARD_VOID_REASON_MAX_LENGTH) {
        errors.reason = `Reason must be ${GIFT_CARD_VOID_REASON_MAX_LENGTH} characters or fewer`;
      } else {
        value.reason = reason || null;
      }
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateGiftCardExceptionListQuery(input = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};
  const value = {};

  const status = normalizeText(firstQueryValue(source.status));
  if (status) {
    if (GIFT_CARD_EXCEPTION_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Choose a valid exception status';
  }

  const order = normalizeText(firstQueryValue(source.order));
  if (order) {
    if (isGiftCardObjectId(order)) value.order = order;
    else errors.order = 'Order id must be a 24-character hex id';
  }

  const rawPage = firstQueryValue(source.page);
  const page =
    rawPage === undefined || rawPage === null || rawPage === ''
      ? 1
      : Number(rawPage);
  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  } else {
    value.page = page;
  }

  const rawLimit = firstQueryValue(source.limit);
  const limit =
    rawLimit === undefined || rawLimit === null || rawLimit === ''
      ? GIFT_CARD_PAGE_SIZE
      : Number(rawLimit);
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > GIFT_CARD_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${GIFT_CARD_MAX_PAGE_SIZE} items per page`;
  } else {
    value.limit = limit;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateGiftCardExceptionResolveInput(input = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};
  const value = {};

  if (typeof source.resolution !== 'string' || !source.resolution.trim()) {
    errors.resolution = 'Enter a resolution note';
  } else {
    const resolution = source.resolution.trim();
    if (resolution.length > GIFT_CARD_RESOLUTION_MAX_LENGTH) {
      errors.resolution = `Resolution must be ${GIFT_CARD_RESOLUTION_MAX_LENGTH} characters or fewer`;
    } else {
      value.resolution = resolution;
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}
