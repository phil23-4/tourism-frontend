// Client-safe helpers for the admin webhook-event list/detail/replay UI.

import { isObjectId } from './recovery.js';

export const WEBHOOK_PROVIDERS = Object.freeze(['stripe', 'paynow']);
export const WEBHOOK_PROVIDER_LABELS = Object.freeze({
  stripe: 'Stripe',
  paynow: 'Paynow',
});

export const WEBHOOK_EVENT_STATUSES = Object.freeze([
  'processing',
  'processed',
  'failed',
  'ignored',
]);

export const WEBHOOK_EVENT_STATUS_LABELS = Object.freeze({
  processing: 'Processing',
  processed: 'Processed',
  failed: 'Failed',
  ignored: 'Ignored',
});

export const WEBHOOK_EVENT_STATUS_TONES = Object.freeze({
  processing: 'warning',
  processed: 'positive',
  failed: 'danger',
  ignored: 'neutral',
});

export const WEBHOOK_EVENT_PAGE_SIZE = 25;
export const WEBHOOK_EVENT_MAX_PAGE_SIZE = 100;

export function webhookProviderLabel(provider) {
  return WEBHOOK_PROVIDER_LABELS[provider] || provider || 'Provider';
}

export function webhookStatusLabel(status) {
  return WEBHOOK_EVENT_STATUS_LABELS[status] || status || 'Event';
}

export function webhookStatusTone(status) {
  return WEBHOOK_EVENT_STATUS_TONES[status] || 'neutral';
}

const WEBHOOK_ERROR_MESSAGES = Object.freeze({
  WEBHOOK_EVENT_NOT_FOUND:
    'That webhook event was not found. Refresh the list and try again.',
  WEBHOOK_EVENT_NOT_REPLAYABLE:
    'Only a failed webhook event can be replayed. Refresh the detail before trying again.',
  WEBHOOK_PAYLOAD_UNAVAILABLE:
    'This event no longer has a retained raw payload, so it cannot be replayed.',
  WEBHOOK_PAYLOAD_INTEGRITY_FAILED:
    'The stored webhook payload failed its integrity check. It cannot be replayed safely.',
  PERMISSION_DENIED:
    'You do not have permission to manage webhook events.',
  VALIDATION_ERROR: 'Check the highlighted fields and try again.',
  IDEMPOTENCY_KEY_REUSED:
    'This replay request was already used with different details. Submit it again.',
  IDEMPOTENCY_IN_PROGRESS:
    'A replay request with these details is still in progress. Refresh shortly.',
  IDEMPOTENCY_KEY_INVALID:
    'The replay request could not be identified. Please try again.',
});

export function webhookErrorMessage(errorCode, fallback) {
  return (
    WEBHOOK_ERROR_MESSAGES[errorCode] ||
    fallback ||
    'We could not complete that webhook request. Please try again.'
  );
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function parsePage(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 ? number : null;
}

function parseIso(value) {
  if (!value) return { value: '' };
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? { error: 'Enter a valid date' }
    : { value: date.toISOString() };
}

export function validateWebhookListQuery(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const value = { page: 1, limit: WEBHOOK_EVENT_PAGE_SIZE };
  const provider = text(source.provider);
  const status = text(source.status);
  const type = text(source.type);
  const eventId = text(source.eventId);
  const payment = text(source.payment);

  if (provider) {
    if (WEBHOOK_PROVIDERS.includes(provider)) value.provider = provider;
    else errors.provider = 'Choose Stripe or Paynow';
  }

  if (status) {
    if (WEBHOOK_EVENT_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Choose a known webhook status';
  }

  if (type) {
    if (type.length > 100) errors.type = 'Type must be 100 characters or fewer';
    else value.type = type;
  }

  if (eventId) {
    if (eventId.length > 200) errors.eventId = 'Event ID must be 200 characters or fewer';
    else value.eventId = eventId;
  }

  if (payment) {
    if (isObjectId(payment)) value.payment = payment;
    else errors.payment = 'Enter a valid payment ID (24 hexadecimal characters)';
  }

  const from = parseIso(text(source.from));
  const to = parseIso(text(source.to));

  if (from.error) errors.from = from.error;
  else if (from.value) value.from = from.value;

  if (to.error) errors.to = to.error;
  else if (to.value) value.to = to.value;

  if (value.from && value.to && Date.parse(value.from) >= Date.parse(value.to)) {
    errors.to = 'The end date must be after the start date';
  }

  const page = parsePage(source.page, 1);
  const limit = parsePage(source.limit, WEBHOOK_EVENT_PAGE_SIZE);

  if (page === null) errors.page = 'Page must be a positive whole number';
  else value.page = page;

  if (
    limit === null ||
    limit > WEBHOOK_EVENT_MAX_PAGE_SIZE
  ) {
    errors.limit = 'Limit must be a whole number between 1 and 100';
  } else {
    value.limit = limit;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function buildWebhookListQuery(value = {}) {
  const source = value && typeof value === 'object' ? value : {};
  const params = new URLSearchParams({
    page: String(Number(source.page) || 1),
    limit: String(Number(source.limit) || WEBHOOK_EVENT_PAGE_SIZE),
  });
  for (const key of ['provider', 'status', 'type', 'eventId', 'payment', 'from', 'to']) {
    if (source[key]) params.set(key, String(source[key]));
  }
  return params.toString();
}

export function validateWebhookReplayInput(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const reason = text(source.reason);
  const errors = {};

  if (reason.length > 1000) {
    errors.reason = 'Reason must be 1000 characters or fewer';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { reason: reason || null },
  };
}

export function isWebhookEventId(value) {
  return typeof value === 'string' && isObjectId(value);
}

export function normalizeWebhookEvent(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const payment =
    source.payment && typeof source.payment === 'object'
      ? source.payment
      : null;

  return {
    ...source,
    id: source.id ? String(source.id) : source._id ? String(source._id) : '',
    provider: typeof source.provider === 'string' ? source.provider : '',
    eventId: typeof source.eventId === 'string' ? source.eventId : '',
    type: typeof source.type === 'string' ? source.type : 'unknown',
    status: typeof source.status === 'string' ? source.status : 'processing',
    attempts: Math.max(0, Number(source.attempts) || 0),
    replayCount: Math.max(0, Number(source.replayCount) || 0),
    payload:
      typeof source.payload === 'string'
        ? source.payload
        : source.payload === null
          ? null
          : undefined,
    error: typeof source.error === 'string' && source.error ? source.error : null,
    payment,
    giftCardOrder:
      source.giftCardOrder && typeof source.giftCardOrder === 'object'
        ? source.giftCardOrder
        : typeof source.giftCardOrder === 'string'
          ? { id: source.giftCardOrder }
          : null,
  };
}

export function hasWebhookPayload(event) {
  return Boolean(event && typeof event.payload === 'string' && event.payload.length);
}

export function canReplayWebhookEvent(event) {
  return Boolean(
    event && event.status === 'failed' && hasWebhookPayload(event)
  );
}

export function webhookPayloadPreview(event) {
  if (!event || typeof event.payload !== 'string') return '';
  try {
    return JSON.stringify(JSON.parse(event.payload), null, 2);
  } catch (error) {
    return event.payload;
  }
}

export function webhookPayloadBytes(event) {
  if (!event || typeof event.payload !== 'string') return 0;
  if (typeof TextEncoder === 'undefined') return event.payload.length;
  return new TextEncoder().encode(event.payload).length;
}
