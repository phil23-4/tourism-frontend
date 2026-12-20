// Invoice and credit-note helpers shared by the admin BFF and browser UI.
//
// The API owns invoice snapshots, numbering, status transitions and credit
// notes. These helpers mirror its validation rules, translate list filters and
// forms into API payloads, normalise either serialized (`id`) or raw Mongoose
// (`_id`) entities, and present invoice state consistently across the admin.

import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import { formatFinanceDateTime } from './finance.js';

export const INVOICE_PAGE_SIZE = 25;
export const INVOICE_MAX_PAGE_SIZE = 100;

export const INVOICE_CURRENCIES = Object.freeze(['USD', 'ZiG']);
export const INVOICE_OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
export const INVOICE_REASON_MAX_LENGTH = 500;

export const INVOICE_STATUSES = Object.freeze([
  'issued',
  'partially_credited',
  'credited',
  'paid',
  'void',
]);

export const INVOICE_STATUS_LABELS = Object.freeze({
  issued: 'Issued',
  partially_credited: 'Partially credited',
  credited: 'Credited',
  paid: 'Paid',
  void: 'Void',
});

export const INVOICE_STATUS_TONES = Object.freeze({
  issued: 'warning',
  partially_credited: 'warning',
  credited: 'neutral',
  paid: 'positive',
  void: 'danger',
});

export const CREDIT_NOTE_STATUSES = Object.freeze(['issued', 'void']);

export const CREDIT_NOTE_STATUS_LABELS = Object.freeze({
  issued: 'Issued',
  void: 'Void',
});

export const CREDIT_NOTE_STATUS_TONES = Object.freeze({
  issued: 'positive',
  void: 'danger',
});

export const INVOICE_LINE_KINDS = Object.freeze([
  'service',
  'discount',
  'adjustment',
]);

export const INVOICE_LINE_KIND_LABELS = Object.freeze({
  service: 'Service',
  discount: 'Discount',
  adjustment: 'Adjustment',
});

export const EMPTY_ISSUE_INVOICE_FORM = Object.freeze({
  bookingId: '',
  dueAt: '',
});

const INVOICE_ERROR_MESSAGES = Object.freeze({
  INVOICE_NOT_FOUND:
    'That invoice no longer exists. Reload the list and try again.',
  INVOICE_HAS_PAYMENTS:
    'This invoice has payments or credit notes, so it cannot be voided.',
  INVOICE_VOID: 'A void invoice cannot be credited.',
  CREDIT_NOTE_EXCEEDS_INVOICE:
    'The credit amount exceeds the balance still available on this invoice.',
  BOOKING_NOT_FOUND:
    'That booking no longer exists. Check the booking id and try again.',
  INVOICE_ALREADY_EXISTS:
    'That booking already has an active invoice. Void or credit the existing one instead.',
  INVOICE_DUE_DATE_INVALID: 'Enter a valid due date for the invoice.',
  VALIDATION_ERROR: 'Check the highlighted fields and try again.',
  PERMISSION_DENIED: 'You do not have permission to manage invoices.',
});

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function requireObject(input) {
  return isPlainObject(input) ? input : {};
}

function isBlank(value) {
  return value === undefined || value === null || value === '';
}

function trimmedText(value) {
  if (value === undefined || value === null) return '';
  return typeof value === 'string' ? value.trim() : String(value).trim();
}

function textOrNull(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text || null;
}

function parseInteger(value) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) ? value : NaN;
  }

  if (typeof value !== 'string') return NaN;

  const text = value.trim();

  if (!/^-?\d+$/.test(text)) return NaN;

  const number = Number(text);

  return Number.isSafeInteger(number) ? number : NaN;
}

// Accept the ISO forms produced by the API and the local `datetime-local`
// value of the issue form (for example `2026-12-01T10:00`).
const ISO_DATE_PATTERN =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

export function isInvoiceId(value) {
  return (
    typeof value === 'string' && INVOICE_OBJECT_ID_PATTERN.test(value)
  );
}

export function validateInvoiceListQuery(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};
  const raw = {
    status: firstQueryValue(source.status),
    currency: firstQueryValue(source.currency),
    booking: firstQueryValue(source.booking),
    user: firstQueryValue(source.user),
    page: firstQueryValue(source.page),
    limit: firstQueryValue(source.limit),
  };

  const status = trimmedText(raw.status);

  if (status) {
    if (INVOICE_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Choose a valid invoice status';
  }

  const currency = trimmedText(raw.currency);

  if (currency) {
    if (INVOICE_CURRENCIES.includes(currency)) value.currency = currency;
    else errors.currency = 'Choose USD or ZiG';
  }

  const booking = trimmedText(raw.booking);

  if (booking) {
    if (INVOICE_OBJECT_ID_PATTERN.test(booking)) value.booking = booking;
    else errors.booking = 'Enter a valid booking id (24 hexadecimal characters)';
  }

  const user = trimmedText(raw.user);

  if (user) {
    if (INVOICE_OBJECT_ID_PATTERN.test(user)) value.user = user;
    else errors.user = 'Enter a valid user id (24 hexadecimal characters)';
  }

  const page = isBlank(raw.page) ? 1 : parseInteger(raw.page);
  const limit = isBlank(raw.limit)
    ? INVOICE_PAGE_SIZE
    : parseInteger(raw.limit);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > INVOICE_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${INVOICE_MAX_PAGE_SIZE} items per page`;
  }

  if (!errors.page) value.page = page;
  if (!errors.limit) value.limit = limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

// Build the query string sent to /v1/admin/invoices from a validated list
// query value. Exported so the BFF and tests use the same filter names.
export function buildInvoiceListQuery(value = {}) {
  const params = new URLSearchParams();
  const page = Number(value.page) || 1;
  const limit = Number(value.limit) || INVOICE_PAGE_SIZE;

  params.set('page', String(page));
  params.set('limit', String(limit));

  for (const key of ['status', 'currency', 'booking', 'user']) {
    if (value[key]) params.set(key, String(value[key]));
  }

  return params.toString();
}

function hasValidCalendarDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateIssueInvoiceInput(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};
  const bookingId = trimmedText(source.bookingId);

  if (!bookingId) {
    errors.bookingId = 'Enter a booking id';
  } else if (!INVOICE_OBJECT_ID_PATTERN.test(bookingId)) {
    errors.bookingId = 'Enter a valid booking id (24 hexadecimal characters)';
  } else {
    value.bookingId = bookingId;
  }

  const dueAtBlank =
    isBlank(source.dueAt) ||
    (typeof source.dueAt === 'string' && source.dueAt.trim() === '');

  if (!dueAtBlank) {
    const raw = source.dueAt;

    if (typeof raw !== 'string' && !(raw instanceof Date)) {
      errors.dueAt = 'Enter a valid due date';
    } else {
      const text = raw instanceof Date ? raw : raw.trim();
      const validText =
        raw instanceof Date ||
        (ISO_DATE_PATTERN.test(text) && hasValidCalendarDate(text));
      const date = raw instanceof Date ? raw : new Date(text);

      if (!validText || Number.isNaN(date.getTime())) {
        errors.dueAt = 'Enter a valid due date';
      } else {
        value.dueAt = date.toISOString();
      }
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateVoidInvoiceInput(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = { reason: null };
  const raw = source.reason;

  if (!isBlank(raw)) {
    if (typeof raw !== 'string') {
      errors.reason = 'Enter a reason of up to 500 characters';
    } else {
      const reason = raw.trim();

      if (reason.length > INVOICE_REASON_MAX_LENGTH) {
        errors.reason = `Keep the reason to ${INVOICE_REASON_MAX_LENGTH} characters or fewer`;
      } else {
        value.reason = reason || null;
      }
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

// Validate a credit-note form. When `options.availableMinor` is supplied (the
// UI always passes totalMinor - creditedMinor) the amount is also bounded so
// the obvious over-credit is caught before the API. The BFF never supplies a
// bound because the API is the authority on the stored invoice balance.
export function validateCreditNoteInput(input = {}, options = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};
  const rawAmount = source.amountMinor;

  if (isBlank(rawAmount)) {
    errors.amountMinor = 'Enter a credit amount';
  } else {
    const amount = parseInteger(rawAmount);

    if (!Number.isInteger(amount)) {
      errors.amountMinor = 'Enter a whole number of minor units';
    } else if (amount < 1) {
      errors.amountMinor = 'Credit amount must be at least 1 minor unit';
    } else {
      value.amountMinor = amount;
    }
  }

  const rawReason = source.reason;
  const reason = typeof rawReason === 'string' ? rawReason.trim() : '';

  if (!reason) {
    errors.reason = 'Enter a reason for the credit note';
  } else if (reason.length > INVOICE_REASON_MAX_LENGTH) {
    errors.reason = `Keep the reason to ${INVOICE_REASON_MAX_LENGTH} characters or fewer`;
  } else {
    value.reason = reason;
  }

  const bound = options?.availableMinor;

  if (
    bound !== undefined &&
    bound !== null &&
    bound !== '' &&
    Number.isFinite(Number(bound)) &&
    value.amountMinor !== undefined
  ) {
    const available = Math.max(0, Math.floor(Number(bound)));

    if (available === 0) {
      errors.amountMinor = 'This invoice has no remaining balance to credit';
    } else if (value.amountMinor > available) {
      errors.amountMinor = `Credit amount must not exceed ${available} minor units`;
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

// Remaining amount that may still be credited on an invoice.
export function invoiceCreditableMinor(invoice) {
  const total = Number(invoice?.totalMinor);
  const credited = Number(invoice?.creditedMinor);

  if (!Number.isFinite(total)) return 0;

  return Math.max(
    0,
    Math.floor(total) - (Number.isFinite(credited) ? Math.floor(credited) : 0)
  );
}

export function formatInvoiceMoney(amountMinor, currency = 'USD') {
  if (isBlank(amountMinor)) return '';

  const formatted = formatMinorAmount(amountMinor, currency);

  return formatted || '';
}

export function formatInvoiceDate(value) {
  return formatFinanceDateTime(value);
}

export function invoiceStatusLabel(status) {
  return (
    INVOICE_STATUS_LABELS[status] ||
    (typeof status === 'string' && status ? status : 'Invoice')
  );
}

export function invoiceStatusTone(status) {
  return INVOICE_STATUS_TONES[status] || 'neutral';
}

export function creditNoteStatusLabel(status) {
  return (
    CREDIT_NOTE_STATUS_LABELS[status] ||
    (typeof status === 'string' && status ? status : 'Credit note')
  );
}

export function creditNoteStatusTone(status) {
  return CREDIT_NOTE_STATUS_TONES[status] || 'neutral';
}

export function invoiceLineKindLabel(kind) {
  return (
    INVOICE_LINE_KIND_LABELS[kind] ||
    (typeof kind === 'string' && kind ? kind : 'Service')
  );
}

export function invoiceErrorMessage(errorCode, fallback) {
  return (
    INVOICE_ERROR_MESSAGES[errorCode] ||
    fallback ||
    'We could not complete that invoice change. Please try again.'
  );
}

function entityId(value) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value !== 'object') return '';

  // BSON ObjectIds expose a Buffer through `.id`, so prefer their canonical
  // hex form before looking at the `.id`/`._id` fields of wrapped documents.
  if (typeof value.toHexString === 'function') {
    const hex = value.toHexString();
    if (typeof hex === 'string' && hex) return hex.trim();
  }

  const id =
    value.id !== undefined && value.id !== null ? value.id : value._id;

  if (id && id !== value) return entityId(id);

  if (id && typeof id.toString === 'function') {
    const text = id.toString();
    return text === '[object Object]' ? '' : text.trim();
  }

  return '';
}

function dateText(value) {
  if (value === null || value === undefined || value === '') return null;

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return date.toISOString();
}

function finiteNumberOr(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback;

  const number = Number(value);

  return Number.isFinite(number) ? number : fallback;
}

function normalizeBooking(value) {
  const source = isPlainObject(value) ? value : {};
  const currency =
    typeof source.currency === 'string' && source.currency
      ? source.currency
      : null;

  return {
    id: entityId(value),
    status: typeof source.status === 'string' ? source.status : null,
    paymentStatus:
      typeof source.paymentStatus === 'string'
        ? source.paymentStatus
        : null,
    departureDate: dateText(source.departureDate),
    totalPriceMinor: isBlank(source.totalPriceMinor)
      ? null
      : finiteNumberOr(source.totalPriceMinor, null),
    currency,
  };
}

function normalizeUser(value) {
  const source = isPlainObject(value) ? value : {};

  return {
    id: entityId(value),
    username: typeof source.username === 'string' ? source.username : null,
    email: typeof source.email === 'string' ? source.email : null,
  };
}

function normalizeLine(value) {
  const source = isPlainObject(value) ? value : {};

  return {
    description:
      typeof source.description === 'string' ? source.description : '',
    quantity: finiteNumberOr(source.quantity, 1),
    unitAmountMinor: finiteNumberOr(source.unitAmountMinor, 0),
    totalMinor: finiteNumberOr(source.totalMinor, 0),
    kind: INVOICE_LINE_KINDS.includes(source.kind) ? source.kind : 'service',
  };
}

// Normalise either a serialized API model (`id`) or a raw Mongoose document
// (`_id`), including populated booking/user relations with their own `_id`.
// Timestamps are optional because the API's toJSON plugin strips
// createdAt/updatedAt; explicit issuedAt/dueAt/paidAt/voidedAt remain.
export function normalizeInvoice(raw) {
  const source = isPlainObject(raw) ? raw : {};
  const metadata = source.metadata;

  return {
    id: entityId(source),
    invoiceNumber:
      typeof source.invoiceNumber === 'string' ? source.invoiceNumber : '',
    booking: normalizeBooking(source.booking),
    user: normalizeUser(source.user),
    currency: INVOICE_CURRENCIES.includes(source.currency)
      ? source.currency
      : 'USD',
    status:
      typeof source.status === 'string' && source.status
        ? source.status
        : 'issued',
    subtotalMinor: finiteNumberOr(source.subtotalMinor, 0),
    discountMinor: finiteNumberOr(source.discountMinor, 0),
    totalMinor: finiteNumberOr(source.totalMinor, 0),
    amountPaidMinor: finiteNumberOr(source.amountPaidMinor, 0),
    creditedMinor: finiteNumberOr(source.creditedMinor, 0),
    balanceMinor: finiteNumberOr(source.balanceMinor, 0),
    lines: Array.isArray(source.lines)
      ? source.lines.filter(isPlainObject).map(normalizeLine)
      : [],
    billingName: textOrNull(source.billingName),
    billingEmail: textOrNull(source.billingEmail),
    dueAt: dateText(source.dueAt),
    issuedAt: dateText(source.issuedAt),
    paidAt: dateText(source.paidAt),
    voidedAt: dateText(source.voidedAt),
    voidReason: textOrNull(source.voidReason),
    createdBy: entityId(source.createdBy) || null,
    updatedBy: entityId(source.updatedBy) || null,
    metadata:
      metadata === undefined || metadata === null ? {} : metadata,
    createdAt: dateText(source.createdAt),
    updatedAt: dateText(source.updatedAt),
  };
}

export function normalizeCreditNote(raw) {
  const source = isPlainObject(raw) ? raw : {};

  return {
    id: entityId(source),
    creditNoteNumber:
      typeof source.creditNoteNumber === 'string'
        ? source.creditNoteNumber
        : '',
    invoiceId: entityId(source.invoice) || null,
    amountMinor: finiteNumberOr(source.amountMinor, 0),
    currency: INVOICE_CURRENCIES.includes(source.currency)
      ? source.currency
      : 'USD',
    reason: typeof source.reason === 'string' ? source.reason : '',
    status:
      typeof source.status === 'string' && source.status
        ? source.status
        : 'issued',
    issuedAt: dateText(source.issuedAt),
    voidedAt: dateText(source.voidedAt),
  };
}

export function invoiceUserLabel(invoice) {
  const user = invoice?.user;

  if (!user) return '';

  return (
    user.username ||
    user.email ||
    (user.id ? `User ${String(user.id).slice(-8).toUpperCase()}` : '')
  );
}
