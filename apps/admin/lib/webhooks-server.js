// Server-side webhook-event list/detail/replay operations for the admin BFF.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import { normalizeIds } from './recovery-server.js';
import {
  buildWebhookListQuery,
  isWebhookEventId,
  validateWebhookListQuery,
  validateWebhookReplayInput,
} from './webhooks.js';

export const WEBHOOKS_API = '/v1/admin/webhooks';
export const WEBHOOK_IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function invalidEventId() {
  return new AdminBffError('Invalid webhook event id', 400, 'VALIDATION_ERROR', {
    webhookEventId: 'Invalid webhook event id',
  });
}

function unexpected(message) {
  return new AdminBffError(message, 502);
}

function eventEntity(raw, message) {
  if (!raw || typeof raw !== 'object') throw unexpected(message);
  const event = normalizeIds(raw);
  if (!event.id) throw unexpected(message);
  return event;
}

function numericSummary(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const [key, value] of Object.entries(source)) {
    const count = Number(value);
    if (Number.isFinite(count) && count >= 0) out[key] = count;
  }
  return out;
}

export async function listAdminWebhookEvents(session, input = {}) {
  const validation = validateWebhookListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${WEBHOOKS_API}?${buildWebhookListQuery(validation.value)}`
  );
  const pageData = data?.webhookEvents;

  if (!pageData || !Array.isArray(pageData.results)) {
    throw unexpected('The API returned an unexpected webhook event list response.');
  }

  return {
    events: pageData.results
      .filter((entry) => entry && typeof entry === 'object')
      .map((entry) => normalizeIds(entry)),
    summary: numericSummary(pageData.summary),
    page: Math.max(1, Number(pageData.page) || validation.value.page),
    limit: Math.max(1, Number(pageData.limit) || validation.value.limit),
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminWebhookEvent(session, webhookEventId) {
  if (!isWebhookEventId(webhookEventId)) throw invalidEventId();

  const data = await callAdminApi(
    session,
    `${WEBHOOKS_API}/${encodeURIComponent(webhookEventId)}`
  );

  return eventEntity(
    data?.webhookEvent,
    'The API returned an unexpected webhook event detail response.'
  );
}

export function resolveWebhookIdempotencyKey(value) {
  const headerValue = Array.isArray(value) ? value[0] : value;

  if (headerValue === undefined || headerValue === null || headerValue === '') {
    return randomUUID();
  }

  if (
    typeof headerValue !== 'string' ||
    !WEBHOOK_IDEMPOTENCY_KEY_PATTERN.test(headerValue)
  ) {
    throw new AdminBffError(
      'Idempotency-Key must be 8-128 characters using letters, numbers, dot, underscore, colon or hyphen.',
      400,
      'IDEMPOTENCY_KEY_INVALID',
      {
        idempotencyKey:
          'Idempotency-Key must be 8-128 characters using letters, numbers, dot, underscore, colon or hyphen.',
      }
    );
  }

  return headerValue;
}

export async function replayAdminWebhookEvent(
  session,
  webhookEventId,
  input = {},
  options = {}
) {
  if (!isWebhookEventId(webhookEventId)) throw invalidEventId();

  const validation = validateWebhookReplayInput(input);
  if (!validation.valid) throw validationError(validation.errors);

  const idempotencyKey = resolveWebhookIdempotencyKey(options.idempotencyKey);
  const data = await callAdminApi(
    session,
    `${WEBHOOKS_API}/${encodeURIComponent(webhookEventId)}/replay`,
    {
      method: 'POST',
      body: validation.value,
      headers: { 'Idempotency-Key': idempotencyKey },
    }
  );

  return eventEntity(
    data?.webhookEvent,
    'The API returned an unexpected webhook replay response.'
  );
}
