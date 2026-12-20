// Notification outbox helpers shared by the admin BFF and browser UI.
//
// The API owns notification persistence, delivery attempts and the retry state
// transition. These helpers mirror its query validation rules, translate list
// filters and retry input into API payloads, normalise either serialized
// (`id`) or raw Mongoose (`_id`) entities and present delivery state
// consistently across the admin.

import { formatFinanceDateTime } from './finance.js';

export const NOTIFICATION_OUTBOX_PAGE_SIZE = 25;
export const NOTIFICATION_OUTBOX_MAX_PAGE_SIZE = 100;
export const NOTIFICATION_RETRY_REASON_MAX_LENGTH = 1000;
export const NOTIFICATION_TYPE_MAX_LENGTH = 100;
export const NOTIFICATION_TEMPLATE_MAX_LENGTH = 120;
export const NOTIFICATION_RECIPIENT_MAX_LENGTH = 254;

export const NOTIFICATION_OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export const NOTIFICATION_STATUSES = Object.freeze([
  'pending',
  'processing',
  'sent',
  'failed',
  'skipped',
]);

export const NOTIFICATION_STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  processing: 'Processing',
  sent: 'Sent',
  failed: 'Failed',
  skipped: 'Skipped',
});

export const NOTIFICATION_STATUS_TONES = Object.freeze({
  pending: 'warning',
  processing: 'neutral',
  sent: 'positive',
  failed: 'danger',
  skipped: 'neutral',
});

export const NOTIFICATION_TYPES = Object.freeze([
  'booking.created',
  'booking.confirmed',
  'booking.cancelled',
  'booking.refunded',
  'booking.reminder',
  'booking.review_request',
  'support.ticket_received',
  'support.reply',
  'gift_card.purchased',
  'announcement',
  'system.generic',
]);

export const NOTIFICATION_TYPE_LABELS = Object.freeze({
  'booking.created': 'Booking created',
  'booking.confirmed': 'Booking confirmed',
  'booking.cancelled': 'Booking cancelled',
  'booking.refunded': 'Booking refunded',
  'booking.reminder': 'Booking reminder',
  'booking.review_request': 'Booking review request',
  'support.ticket_received': 'Support ticket received',
  'support.reply': 'Support reply',
  'gift_card.purchased': 'Gift card purchased',
  announcement: 'Announcement',
  'system.generic': 'System message',
});

export const NOTIFICATION_CHANNELS = Object.freeze([
  'email',
  'sms',
  'whatsapp',
]);

export const NOTIFICATION_CHANNEL_LABELS = Object.freeze({
  email: 'Email',
  sms: 'SMS',
  whatsapp: 'WhatsApp',
});

export const EMPTY_NOTIFICATION_FILTERS = Object.freeze({
  status: '',
  type: '',
  channel: '',
  template: '',
  recipient: '',
  booking: '',
  user: '',
  from: '',
  to: '',
});

export const NOTIFICATION_FILTER_KEYS = Object.freeze(
  Object.keys(EMPTY_NOTIFICATION_FILTERS)
);

const NOTIFICATION_ERROR_MESSAGES = Object.freeze({
  NOTIFICATION_NOT_FOUND:
    'That notification no longer exists. Reload the outbox and try again.',
  NOTIFICATION_NOT_RETRYABLE:
    'Only failed deliveries can be retried. This notification may have changed since you loaded it. Refresh and try again.',
  VALIDATION_ERROR: 'Check the highlighted fields and try again.',
  IDEMPOTENCY_KEY_REUSED:
    'This retry was already submitted with different details. Close the dialog and try again.',
  IDEMPOTENCY_IN_PROGRESS:
    'This retry is already being processed. Wait a moment, then refresh the notification.',
  IDEMPOTENCY_KEY_INVALID:
    'We could not safely submit this retry. Close the dialog and try again.',
  PERMISSION_DENIED: 'You do not have permission to retry notifications.',
  UNAUTHORIZED: 'Your session has expired. Please sign in again.',
});

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/;
const ISO_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})$/;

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

function isCalendarDate(value) {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

// The API validates from/to with Joi's ISO date rule. Accept the ISO forms the
// API produces plus the date-only and `datetime-local` forms an operator can
// enter, and return the ISO instant that is sent upstream.
export function notificationDateFilterToIso(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : value.toISOString();
  }

  if (typeof value !== 'string') return '';

  const text = value.trim();

  if (!text) return '';

  if (DATE_ONLY_PATTERN.test(text)) {
    return isCalendarDate(text) ? `${text}T00:00:00.000Z` : '';
  }

  if (
    !LOCAL_DATE_TIME_PATTERN.test(text) &&
    !ISO_DATE_TIME_PATTERN.test(text)
  ) {
    return '';
  }

  if (!isCalendarDate(text.slice(0, 10))) return '';

  const date = new Date(text);

  if (Number.isNaN(date.getTime())) return '';

  return date.toISOString();
}

// Converts an ISO timestamp into the value a `datetime-local` input expects,
// using the operator's local time zone. Returns '' for missing/invalid dates.
export function notificationDateTimeLocalValue(value) {
  if (!value) return '';

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  const pad = (part) => String(part).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function isNotificationId(value) {
  return (
    typeof value === 'string' && NOTIFICATION_OBJECT_ID_PATTERN.test(value)
  );
}

export function validateNotificationListQuery(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};
  const raw = {};

  for (const key of [
    'status',
    'type',
    'channel',
    'template',
    'recipient',
    'booking',
    'user',
    'from',
    'to',
    'page',
    'limit',
  ]) {
    raw[key] = firstQueryValue(source[key]);
  }

  const status = trimmedText(raw.status);

  if (status) {
    if (NOTIFICATION_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Choose a valid notification status';
  }

  const type = trimmedText(raw.type);

  if (type) {
    if (type.length > NOTIFICATION_TYPE_MAX_LENGTH) {
      errors.type = `Keep the notification type to ${NOTIFICATION_TYPE_MAX_LENGTH} characters or fewer`;
    } else {
      value.type = type;
    }
  }

  const channel = trimmedText(raw.channel);

  if (channel) {
    if (NOTIFICATION_CHANNELS.includes(channel)) value.channel = channel;
    else errors.channel = 'Choose email, SMS or WhatsApp';
  }

  const template = trimmedText(raw.template);

  if (template) {
    if (template.length > NOTIFICATION_TEMPLATE_MAX_LENGTH) {
      errors.template = `Keep the template name to ${NOTIFICATION_TEMPLATE_MAX_LENGTH} characters or fewer`;
    } else {
      value.template = template;
    }
  }

  const recipient = trimmedText(raw.recipient);

  if (recipient) {
    if (recipient.length > NOTIFICATION_RECIPIENT_MAX_LENGTH) {
      errors.recipient = `Keep the recipient to ${NOTIFICATION_RECIPIENT_MAX_LENGTH} characters or fewer`;
    } else {
      value.recipient = recipient;
    }
  }

  const booking = trimmedText(raw.booking);

  if (booking) {
    if (NOTIFICATION_OBJECT_ID_PATTERN.test(booking)) value.booking = booking;
    else errors.booking = 'Enter a valid booking id (24 hexadecimal characters)';
  }

  const user = trimmedText(raw.user);

  if (user) {
    if (NOTIFICATION_OBJECT_ID_PATTERN.test(user)) value.user = user;
    else errors.user = 'Enter a valid user id (24 hexadecimal characters)';
  }

  for (const [key, label] of [
    ['from', 'start'],
    ['to', 'end'],
  ]) {
    if (isBlank(raw[key]) || raw[key] === '') continue;

    const iso = notificationDateFilterToIso(raw[key]);

    if (!iso) errors[key] = `Enter a valid ${label} date and time`;
    else value[key] = iso;
  }

  const page = isBlank(raw.page) ? 1 : parseInteger(raw.page);
  const limit = isBlank(raw.limit)
    ? NOTIFICATION_OUTBOX_PAGE_SIZE
    : parseInteger(raw.limit);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > NOTIFICATION_OUTBOX_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${NOTIFICATION_OUTBOX_MAX_PAGE_SIZE} items per page`;
  }

  if (!errors.page) value.page = page;
  if (!errors.limit) value.limit = limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

// Build the query string sent to /v1/admin/notification-outbox from a
// validated list query value. Exported so the BFF and tests use the same
// filter names.
export function buildNotificationListQuery(value = {}) {
  const params = new URLSearchParams();
  const page = Number(value.page) || 1;
  const limit = Number(value.limit) || NOTIFICATION_OUTBOX_PAGE_SIZE;

  params.set('page', String(page));
  params.set('limit', String(limit));

  for (const key of [
    'status',
    'type',
    'channel',
    'template',
    'recipient',
    'booking',
    'user',
    'from',
    'to',
  ]) {
    const raw = value[key];
    const text = typeof raw === 'string' ? raw.trim() : raw;

    if (text) params.set(key, String(text));
  }

  return params.toString();
}

// Initialise the outbox filter form from URL query parameters. Invalid values
// are ignored individually rather than surfaced as page-load errors, so
// shortcut links such as `?status=failed` stay forgiving.
export function notificationFiltersFromQuery(query = {}) {
  const source = requireObject(query);
  const candidate = {};

  for (const key of NOTIFICATION_FILTER_KEYS) {
    const raw = firstQueryValue(source[key]);

    if (typeof raw === 'string' && raw.trim()) candidate[key] = raw;
  }

  const validation = validateNotificationListQuery({
    ...candidate,
    page: 1,
    limit: NOTIFICATION_OUTBOX_PAGE_SIZE,
  });
  const filters = { ...EMPTY_NOTIFICATION_FILTERS };

  for (const key of NOTIFICATION_FILTER_KEYS) {
    if (key === 'from' || key === 'to') continue;

    const value = validation.value[key];

    if (typeof value === 'string') filters[key] = value;
  }

  for (const key of ['from', 'to']) {
    if (validation.value[key]) {
      filters[key] = notificationDateTimeLocalValue(validation.value[key]);
    }
  }

  return filters;
}

export function validateNotificationRetryInput(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = { reason: null };
  const raw = source.reason;

  if (!isBlank(raw)) {
    if (typeof raw !== 'string') {
      errors.reason = `Enter a reason of up to ${NOTIFICATION_RETRY_REASON_MAX_LENGTH} characters`;
    } else {
      const reason = raw.trim();

      if (reason.length > NOTIFICATION_RETRY_REASON_MAX_LENGTH) {
        errors.reason = `Keep the reason to ${NOTIFICATION_RETRY_REASON_MAX_LENGTH} characters or fewer`;
      } else {
        value.reason = reason || null;
      }
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function notificationStatusLabel(status) {
  return (
    NOTIFICATION_STATUS_LABELS[status] ||
    (typeof status === 'string' && status ? status : 'Notification')
  );
}

export function notificationStatusTone(status) {
  return NOTIFICATION_STATUS_TONES[status] || 'neutral';
}

export function notificationTypeLabel(type) {
  return (
    NOTIFICATION_TYPE_LABELS[type] ||
    (typeof type === 'string' && type ? type : 'Notification')
  );
}

export function notificationChannelLabel(channel) {
  return (
    NOTIFICATION_CHANNEL_LABELS[channel] ||
    (typeof channel === 'string' && channel ? channel : '—')
  );
}

export function notificationErrorMessage(errorCode, fallback) {
  const code =
    typeof errorCode === 'string'
      ? errorCode
      : errorCode?.errorCode || errorCode?.code;

  if (code && NOTIFICATION_ERROR_MESSAGES[code]) {
    return NOTIFICATION_ERROR_MESSAGES[code];
  }

  if (typeof errorCode?.message === 'string' && errorCode.message.trim()) {
    return errorCode.message.trim();
  }

  return (
    fallback || 'We could not complete that notification request. Please try again.'
  );
}

// Fill every status key with a non-negative count. The API aggregate omits
// statuses with zero rows, so the UI always works with a complete map.
export function normalizeNotificationSummary(summary) {
  const source = isPlainObject(summary) ? summary : {};
  const counts = {};

  for (const status of NOTIFICATION_STATUSES) {
    const count = Number(source[status]);
    counts[status] =
      Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  }

  return counts;
}

export function formatNotificationDateTime(value) {
  return formatFinanceDateTime(value) || '—';
}

export function formatNotificationPayload(payload) {
  if (payload === undefined || payload === null) return '';

  try {
    const text = JSON.stringify(payload, null, 2);
    return text === undefined ? '' : text;
  } catch (error) {
    return '';
  }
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

  return {
    id: entityId(value) || null,
    status: textOrNull(source.status),
    paymentStatus: textOrNull(source.paymentStatus),
    departureDate: dateText(source.departureDate),
    totalPriceMinor: finiteNumberOr(source.totalPriceMinor, null),
    currency: textOrNull(source.currency),
  };
}

function normalizeUser(value) {
  const source = isPlainObject(value) ? value : {};

  return {
    id: entityId(value) || null,
    username: textOrNull(source.username),
    email: textOrNull(source.email),
    role: textOrNull(source.role),
  };
}

function normalizePayload(payload) {
  if (payload === undefined || payload === null) return null;
  return payload;
}

// Normalise either a serialized API model (`id`) or a raw Mongoose document
// (`_id`), including populated booking/user relations with their own `_id`.
// The API's toJSON plugin strips createdAt/updatedAt, so those timestamps stay
// optional (`null` when missing) instead of being fabricated.
export function normalizeNotification(raw) {
  const source = isPlainObject(raw) ? raw : {};

  return {
    id: entityId(source),
    type: textOrNull(source.type),
    channel: textOrNull(source.channel),
    recipient: textOrNull(source.recipient),
    template: textOrNull(source.template),
    payload: normalizePayload(source.payload),
    locale: textOrNull(source.locale),
    respectPreferences:
      typeof source.respectPreferences === 'boolean'
        ? source.respectPreferences
        : null,
    status:
      typeof source.status === 'string' && source.status
        ? source.status
        : 'pending',
    attempts: finiteNumberOr(source.attempts, 0),
    maxAttempts: finiteNumberOr(source.maxAttempts, null),
    nextAttemptAt: dateText(source.nextAttemptAt),
    lockedAt: dateText(source.lockedAt),
    lockId: textOrNull(source.lockId),
    sentAt: dateText(source.sentAt),
    lastError: textOrNull(source.lastError),
    retryCount: finiteNumberOr(source.retryCount, 0),
    lastRetryAt: dateText(source.lastRetryAt),
    dedupeKey: textOrNull(source.dedupeKey),
    booking: normalizeBooking(source.booking),
    user: normalizeUser(source.user),
    createdAt: dateText(source.createdAt),
    updatedAt: dateText(source.updatedAt),
  };
}
