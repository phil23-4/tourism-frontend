import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildEnvelope,
  buildSentryEvent,
  getDsn,
  getEnvironment,
  getRelease,
  parseDsn,
  sendSentryEvent,
} from '../../lib/sentry.js';
import { captureException } from '../../lib/monitoring.js';

const DSN = 'https://public-key@o1.ingest.sentry.io/123456';

test('parseDsn extracts the envelope endpoint and auth header', () => {
  const parsed = parseDsn(DSN);

  assert.equal(parsed.publicKey, 'public-key');
  assert.equal(parsed.projectId, '123456');
  assert.equal(parsed.endpoint, 'https://o1.ingest.sentry.io/api/123456/envelope/');
  assert.match(parsed.auth, /sentry_version=7/);
  assert.match(parsed.auth, /sentry_key=public-key/);
});

test('parseDsn rejects missing or malformed DSNs', () => {
  assert.equal(parseDsn(null), null);
  assert.equal(parseDsn(''), null);
  assert.equal(parseDsn('not a url'), null);
  assert.equal(parseDsn('https://o1.ingest.sentry.io/'), null);
  assert.equal(parseDsn('ftp://key@host/1'), null);
});

test('getDsn prefers the public variable and falls back to the server one', () => {
  const previousPublic = process.env.NEXT_PUBLIC_SENTRY_DSN;
  const previousServer = process.env.SENTRY_DSN;

  process.env.NEXT_PUBLIC_SENTRY_DSN = 'https://pub@host/1';
  process.env.SENTRY_DSN = 'https://server@host/2';
  assert.equal(getDsn(), 'https://pub@host/1');

  delete process.env.NEXT_PUBLIC_SENTRY_DSN;
  assert.equal(getDsn(), 'https://server@host/2');

  delete process.env.SENTRY_DSN;
  assert.equal(getDsn(), null);

  if (previousPublic !== undefined) process.env.NEXT_PUBLIC_SENTRY_DSN = previousPublic;
  if (previousServer !== undefined) process.env.SENTRY_DSN = previousServer;
});

test('environment and release are derived from deployment variables', () => {
  const env = process.env.NEXT_PUBLIC_ENVIRONMENT;
  const release = process.env.NEXT_PUBLIC_RELEASE;

  process.env.NEXT_PUBLIC_ENVIRONMENT = 'preview';
  process.env.NEXT_PUBLIC_RELEASE = 'abc123';
  assert.equal(getEnvironment(), 'preview');
  assert.equal(getRelease(), 'abc123');

  delete process.env.NEXT_PUBLIC_ENVIRONMENT;
  delete process.env.NEXT_PUBLIC_RELEASE;
  assert.equal(getEnvironment(), process.env.NODE_ENV || 'development');
  assert.equal(getRelease(), process.env.VERCEL_GIT_COMMIT_SHA);

  if (env !== undefined) process.env.NEXT_PUBLIC_ENVIRONMENT = env;
  if (release !== undefined) process.env.NEXT_PUBLIC_RELEASE = release;
});

test('buildSentryEvent produces a Sentry event with context', () => {
  const error = new Error('boom');
  error.name = 'ApiError';

  const event = buildSentryEvent(error, {
    environment: 'production',
    release: 'release-1',
    tags: { route: '/api/test' },
    extra: { status: 500 },
    url: 'https://app.test/attractions',
  });

  assert.match(event.event_id, /^[0-9a-f]{32}$/);
  assert.equal(event.level, 'error');
  assert.equal(event.environment, 'production');
  assert.equal(event.release, 'release-1');
  assert.equal(event.message.formatted, 'boom');
  assert.equal(event.exception.values[0].type, 'ApiError');
  assert.equal(event.tags.route, '/api/test');
  assert.equal(event.extra.status, 500);
  assert.equal(event.request.url, 'https://app.test/attractions');
  assert.ok(event.timestamp > 0);
});

test('buildEnvelope writes header, item and payload lines', () => {
  const event = buildSentryEvent(new Error('boom'), { environment: 'test' });
  const envelope = buildEnvelope(event);
  const lines = envelope.split('\n');

  assert.equal(lines.length, 4); // header, item, payload, trailing empty
  assert.equal(JSON.parse(lines[0]).event_id, event.event_id);
  assert.equal(JSON.parse(lines[1]).type, 'event');
  assert.equal(JSON.parse(lines[2]).message.formatted, 'boom');
});

test('sendSentryEvent posts an envelope with Sentry auth', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    return new Response('', { status: 200 });
  });

  const event = buildSentryEvent(new Error('boom'), { environment: 'test' });
  const sent = sendSentryEvent(event, parseDsn(DSN));

  assert.equal(sent, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://o1.ingest.sentry.io/api/123456/envelope/');
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.headers['Content-Type'], 'application/x-sentry-envelope');
  assert.match(calls[0].options.headers['X-Sentry-Auth'], /sentry_key=public-key/);
  assert.ok(calls[0].options.body.includes('"type":"event"'));
});

test('sendSentryEvent is a no-op without a DSN', () => {
  assert.equal(sendSentryEvent(buildSentryEvent(new Error('x')), null), false);
});

test('captureException reports to Sentry when a DSN is configured', async (t) => {
  const previousDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  const previousWebhook = process.env.NEXT_PUBLIC_ERROR_REPORT_URL;

  process.env.NEXT_PUBLIC_SENTRY_DSN = DSN;
  delete process.env.NEXT_PUBLIC_ERROR_REPORT_URL;

  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    return new Response('', { status: 200 });
  });

  const payload = captureException(new Error('sentry-boom'), { route: '/api/test' });

  assert.equal(payload.message, 'sentry-boom');
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.includes('/api/123456/envelope/'));

  if (previousDsn !== undefined) process.env.NEXT_PUBLIC_SENTRY_DSN = previousDsn;
  else delete process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (previousWebhook !== undefined) process.env.NEXT_PUBLIC_ERROR_REPORT_URL = previousWebhook;
});
