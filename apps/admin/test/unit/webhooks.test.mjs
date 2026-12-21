import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildWebhookListQuery,
  canReplayWebhookEvent,
  hasWebhookPayload,
  isWebhookEventId,
  normalizeWebhookEvent,
  validateWebhookListQuery,
  validateWebhookReplayInput,
  webhookErrorMessage,
  webhookPayloadBytes,
  webhookPayloadPreview,
  webhookProviderLabel,
  webhookStatusLabel,
  webhookStatusTone,
} from '../../lib/webhooks.js';

const PAYMENT_ID = 'a'.repeat(24);

test('webhook labels, tones and error copy cover providers and states', () => {
  assert.equal(webhookProviderLabel('stripe'), 'Stripe');
  assert.equal(webhookProviderLabel('paynow'), 'Paynow');
  assert.equal(webhookStatusLabel('failed'), 'Failed');
  assert.equal(webhookStatusTone('processed'), 'positive');
  assert.equal(webhookStatusTone('failed'), 'danger');
  assert.match(webhookErrorMessage('WEBHOOK_PAYLOAD_UNAVAILABLE'), /retained raw payload/);
  assert.equal(
    webhookErrorMessage('UNKNOWN', 'Fallback'),
    'Fallback'
  );
});

test('validateWebhookListQuery trims filters and validates dates and pagination', () => {
  const result = validateWebhookListQuery({
    provider: 'stripe',
    status: 'failed',
    type: ' payment_intent.payment_failed ',
    eventId: ' evt_123 ',
    payment: ` ${PAYMENT_ID} `,
    from: '2026-12-01',
    to: '2026-12-15T23:59:59.999Z',
    page: '2',
    limit: '10',
  });

  assert.equal(result.valid, true);
  assert.equal(result.value.provider, 'stripe');
  assert.equal(result.value.status, 'failed');
  assert.equal(result.value.type, 'payment_intent.payment_failed');
  assert.equal(result.value.eventId, 'evt_123');
  assert.equal(result.value.payment, PAYMENT_ID);
  assert.equal(result.value.from, '2026-12-01T00:00:00.000Z');
  assert.equal(result.value.to, '2026-12-15T23:59:59.999Z');
  assert.equal(result.value.page, 2);
  assert.equal(result.value.limit, 10);

  assert.equal(validateWebhookListQuery({}).value.page, 1);
  assert.equal(validateWebhookListQuery({}).value.limit, 25);
  assert.ok(validateWebhookListQuery({ provider: 'cash' }).errors.provider);
  assert.ok(validateWebhookListQuery({ status: 'done' }).errors.status);
  assert.ok(validateWebhookListQuery({ payment: 'nope' }).errors.payment);
  assert.ok(validateWebhookListQuery({ type: 'x'.repeat(101) }).errors.type);
  assert.ok(validateWebhookListQuery({ eventId: 'x'.repeat(201) }).errors.eventId);
  assert.ok(validateWebhookListQuery({ from: 'not-a-date' }).errors.from);
  assert.ok(
    validateWebhookListQuery({
      from: '2026-12-15T00:00:00.000Z',
      to: '2026-12-01T00:00:00.000Z',
    }).errors.to
  );
  assert.ok(validateWebhookListQuery({ page: '0' }).errors.page);
  assert.ok(validateWebhookListQuery({ limit: '101' }).errors.limit);
});

test('buildWebhookListQuery includes only set filters and pagination', () => {
  const query = buildWebhookListQuery({
    provider: 'paynow',
    status: 'failed',
    type: 'paynow.paid',
    eventId: 'evt-1',
    payment: PAYMENT_ID,
    from: '2026-12-01T00:00:00.000Z',
    to: '2026-12-15T23:59:59.999Z',
    page: 2,
    limit: 10,
  });

  assert.match(query, /page=2/);
  assert.match(query, /limit=10/);
  assert.match(query, /provider=paynow/);
  assert.match(query, /status=failed/);
  assert.match(query, /type=paynow.paid/);
  assert.match(query, /eventId=evt-1/);
  assert.match(query, new RegExp(`payment=${PAYMENT_ID}`));
  assert.match(query, /from=2026-12-01T00/);
  assert.match(query, /to=2026-12-15T23/);
});

test('validateWebhookReplayInput allows an omitted reason and bounds its length', () => {
  assert.deepEqual(validateWebhookReplayInput({}).value, { reason: null });
  assert.deepEqual(validateWebhookReplayInput({ reason: '  retry  ' }).value, {
    reason: 'retry',
  });
  assert.ok(
    validateWebhookReplayInput({ reason: 'x'.repeat(1001) }).errors.reason
  );
  assert.equal(isWebhookEventId(PAYMENT_ID), true);
  assert.equal(isWebhookEventId('nope'), false);
});

test('webhook payload helpers identify replayable failed events', () => {
  const failedWithPayload = normalizeWebhookEvent({
    _id: PAYMENT_ID,
    provider: 'stripe',
    eventId: 'evt_1',
    type: 'payment_intent.payment_failed',
    status: 'failed',
    attempts: 2,
    replayCount: 1,
    payload: '{"hello":"world"}',
    error: 'Provider amount mismatch',
  });

  assert.equal(failedWithPayload.id, PAYMENT_ID);
  assert.equal(failedWithPayload.attempts, 2);
  assert.equal(failedWithPayload.replayCount, 1);
  assert.equal(hasWebhookPayload(failedWithPayload), true);
  assert.equal(canReplayWebhookEvent(failedWithPayload), true);
  assert.equal(
    webhookPayloadPreview(failedWithPayload),
    '{\n  "hello": "world"\n}'
  );
  assert.equal(webhookPayloadBytes(failedWithPayload), 17);

  const noPayload = normalizeWebhookEvent({
    id: PAYMENT_ID,
    status: 'failed',
    payload: null,
  });
  assert.equal(hasWebhookPayload(noPayload), false);
  assert.equal(canReplayWebhookEvent(noPayload), false);

  const processed = normalizeWebhookEvent({
    id: PAYMENT_ID,
    status: 'processed',
    payload: 'raw=value',
  });
  assert.equal(canReplayWebhookEvent(processed), false);
  assert.equal(webhookPayloadPreview(processed), 'raw=value');

  assert.equal(
    webhookPayloadPreview({ payload: 'not-json' }),
    'not-json'
  );
  assert.equal(webhookPayloadBytes({ payload: null }), 0);
});
