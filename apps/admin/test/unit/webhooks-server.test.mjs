import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  WEBHOOKS_API,
  getAdminWebhookEvent,
  listAdminWebhookEvents,
  replayAdminWebhookEvent,
  resolveWebhookIdempotencyKey,
} from '../../lib/webhooks-server.js';

const EVENT_ID = 'a'.repeat(24);
const PAYMENT_ID = 'b'.repeat(24);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const RAW_EVENT = {
  _id: EVENT_ID,
  provider: 'stripe',
  eventId: 'evt_failed_1',
  type: 'payment_intent.payment_failed',
  status: 'failed',
  attempts: 2,
  replayCount: 1,
  payloadHash: 'hash',
  error: 'Provider amount mismatch',
  payment: PAYMENT_ID,
  processedAt: null,
  lastReplayedAt: '2026-12-21T10:00:00.000Z',
};

const RAW_DETAIL = {
  ...RAW_EVENT,
  payload: '{"hello":"world"}',
  payment: { _id: PAYMENT_ID, reference: 'PAY-ABC', status: 'failed' },
};

function createSession(handler) {
  const calls = [];

  return {
    calls,
    async request(path, options) {
      calls.push({ path, options });
      return handler(path, options);
    },
  };
}

function envelope(data) {
  return { ok: true, data: { status: 'success', ...data } };
}

test('listAdminWebhookEvents maps filters, pagination, summary and normalized ids', async () => {
  const session = createSession((path) => {
    assert.match(path, /^\/v1\/admin\/webhooks\?/);
    assert.match(path, /provider=stripe/);
    assert.match(path, /status=failed/);
    assert.match(path, /type=payment_intent.payment_failed/);
    assert.match(path, /eventId=evt_failed_1/);
    assert.match(path, new RegExp(`payment=${PAYMENT_ID}`));
    assert.match(path, /page=2/);
    assert.match(path, /limit=10/);

    return envelope({
      webhookEvents: {
        results: [RAW_EVENT],
        summary: { failed: '3', processed: 2, nonsense: 'x' },
        page: '2',
        limit: '10',
        totalPages: '3',
        totalResults: '21',
      },
    });
  });

  const result = await listAdminWebhookEvents(session, {
    provider: 'stripe',
    status: 'failed',
    type: 'payment_intent.payment_failed',
    eventId: 'evt_failed_1',
    payment: PAYMENT_ID,
    page: '2',
    limit: '10',
  });

  assert.equal(result.events.length, 1);
  assert.equal(result.events[0].id, EVENT_ID);
  assert.equal(result.events[0].payment, PAYMENT_ID);
  assert.deepEqual(result.summary, { failed: 3, processed: 2 });
  assert.equal(result.page, 2);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);
});

test('listAdminWebhookEvents rejects invalid filters before the API', async () => {
  const session = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => listAdminWebhookEvents(session, { payment: 'nope' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(session.calls.length, 0);
});

test('getAdminWebhookEvent validates the id and normalizes detail including payload and payment', async () => {
  const session = createSession((path) => {
    assert.equal(path, `${WEBHOOKS_API}/${EVENT_ID}`);
    return envelope({ webhookEvent: RAW_DETAIL });
  });

  const event = await getAdminWebhookEvent(session, EVENT_ID);

  assert.equal(event.id, EVENT_ID);
  assert.equal(event.payload, '{"hello":"world"}');
  assert.equal(event.payment.id, PAYMENT_ID);
  assert.equal(event.payment.reference, 'PAY-ABC');

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => getAdminWebhookEvent(invalid, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);
});

test('replayAdminWebhookEvent posts the reason and idempotency key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `${WEBHOOKS_API}/${EVENT_ID}/replay`);
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, { reason: 'Provider outage resolved' });
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({
      webhookEvent: { ...RAW_EVENT, status: 'processed', attempts: 3, replayCount: 2 },
    });
  });

  const event = await replayAdminWebhookEvent(
    session,
    EVENT_ID,
    { reason: '  Provider outage resolved  ' }
  );

  assert.equal(event.id, EVENT_ID);
  assert.equal(event.status, 'processed');
  assert.equal(event.attempts, 3);
});

test('replayAdminWebhookEvent accepts a client idempotency key and validates inputs', async () => {
  const session = createSession((path, options) => {
    assert.equal(options.headers['Idempotency-Key'], 'webhook-key-12345678');
    return envelope({ webhookEvent: RAW_EVENT });
  });
  await replayAdminWebhookEvent(
    session,
    EVENT_ID,
    { reason: '' },
    { idempotencyKey: 'webhook-key-12345678' }
  );

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => replayAdminWebhookEvent(invalid, 'nope', {}),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => replayAdminWebhookEvent(invalid, EVENT_ID, { reason: 'x'.repeat(1001) }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);
});

test('resolveWebhookIdempotencyKey generates or validates a key', () => {
  assert.equal(resolveWebhookIdempotencyKey('webhook-key-12345678'), 'webhook-key-12345678');
  assert.match(resolveWebhookIdempotencyKey(undefined), UUID_PATTERN);
  assert.throws(
    () => resolveWebhookIdempotencyKey('short'),
    (error) => error instanceof AdminBffError && error.errorCode === 'IDEMPOTENCY_KEY_INVALID'
  );
});

test('replay and detail reject malformed envelopes', async () => {
  const malformed = createSession(() => envelope({}));
  await assert.rejects(
    () => replayAdminWebhookEvent(malformed, EVENT_ID, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );
  await assert.rejects(
    () => getAdminWebhookEvent(malformed, EVENT_ID),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});
