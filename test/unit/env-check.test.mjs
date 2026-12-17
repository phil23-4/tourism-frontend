import test from 'node:test';
import assert from 'node:assert/strict';

import { validateEnv } from '../../lib/env-check.js';

function validEnv() {
  return {
    NEXT_PUBLIC_API_URL: 'https://api.example.com',
    NEXT_PUBLIC_SITE_URL: 'https://visit.example.com',
    NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN: 'pk.abc123',
    SMTP_HOST: 'smtp.example.com',
    SMTP_PORT: '465',
    SMTP_USER: 'user',
    SMTP_PASS: 'pass',
    SMTP_FROM: 'Visit Zimbabwe <no-reply@example.com>',
    CONTACT_EMAIL: 'info@example.com',
    NEWSLETTER_WEBHOOK_URL: 'https://hooks.example.com/newsletter',
    SENTRY_DSN: 'https://key@o1.ingest.sentry.io/123',
    UPSTASH_REDIS_REST_URL: 'https://redis.example.com',
    UPSTASH_REDIS_REST_TOKEN: 'token',
    NEXT_PUBLIC_RELEASE: 'abc123',
  };
}

test('strict mode passes a complete environment', () => {
  const report = validateEnv(validEnv(), { mode: 'strict' });

  assert.equal(report.ok, true);
  assert.equal(report.errors.length, 0);
});

test('strict mode reports missing required values', () => {
  const env = validEnv();
  delete env.SMTP_HOST;
  delete env.NEWSLETTER_WEBHOOK_URL;
  delete env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

  const report = validateEnv(env, { mode: 'strict' });

  assert.equal(report.ok, false);
  for (const name of ['SMTP_HOST', 'NEWSLETTER_WEBHOOK_URL', 'NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN']) {
    assert.ok(report.errors.some((item) => item.name === name), `${name} should be an error`);
  }
});

test('ci mode only requires the build variables', () => {
  const report = validateEnv(
    {
      NEXT_PUBLIC_API_URL: 'https://api.example.com',
      NEXT_PUBLIC_SITE_URL: 'https://visit.example.com',
    },
    { mode: 'ci' }
  );

  assert.equal(report.ok, true);
  assert.ok(report.warnings.some((item) => item.name === 'SENTRY_DSN'));
});

test('flags an API URL that includes a version suffix', () => {
  const report = validateEnv(
    { ...validEnv(), NEXT_PUBLIC_API_URL: 'https://api.example.com/api/v1' },
    { mode: 'strict' }
  );

  const item = report.errors.find((entry) => entry.name === 'NEXT_PUBLIC_API_URL');
  assert.ok(item);
  assert.match(item.message, /remove \/v1/);
});

test('flags insecure or localhost site URLs', () => {
  const insecure = validateEnv(
    { ...validEnv(), NEXT_PUBLIC_SITE_URL: 'http://visit.example.com' },
    { mode: 'strict' }
  );
  assert.ok(insecure.errors.some((item) => item.name === 'NEXT_PUBLIC_SITE_URL'));

  const localhost = validateEnv(
    { ...validEnv(), NEXT_PUBLIC_SITE_URL: 'https://localhost:3000' },
    { mode: 'strict' }
  );
  assert.ok(localhost.errors.some((item) => item.message.includes('localhost')));
});

test('validates SMTP port and contact email', () => {
  const report = validateEnv(
    { ...validEnv(), SMTP_PORT: '2525', CONTACT_EMAIL: 'not-an-email' },
    { mode: 'strict' }
  );

  assert.ok(report.errors.some((item) => item.name === 'SMTP_PORT'));
  assert.ok(report.errors.some((item) => item.name === 'CONTACT_EMAIL'));
});

test('flags invalid Sentry DSNs but tolerates absence', () => {
  const invalid = validateEnv({ ...validEnv(), SENTRY_DSN: 'nope' }, { mode: 'strict' });
  assert.ok(invalid.errors.some((item) => item.name === 'SENTRY_DSN'));

  const env = validEnv();
  delete env.SENTRY_DSN;
  const missing = validateEnv(env, { mode: 'strict' });
  assert.ok(missing.warnings.some((item) => item.name === 'SENTRY_DSN'));
  assert.equal(missing.ok, true);
});

test('requires both Redis values when one is present', () => {
  const env = validEnv();
  delete env.UPSTASH_REDIS_REST_TOKEN;

  const report = validateEnv(env, { mode: 'strict' });

  assert.ok(report.errors.some((item) => item.name === 'RATE_LIMIT_REDIS'));
});

test('warns when durable rate limiting is not configured', () => {
  const env = validEnv();
  delete env.UPSTASH_REDIS_REST_URL;
  delete env.UPSTASH_REDIS_REST_TOKEN;

  const report = validateEnv(env, { mode: 'strict' });

  assert.equal(report.ok, true);
  assert.ok(report.warnings.some((item) => item.name === 'RATE_LIMIT_REDIS'));
});

test('warns when the newsletter webhook token is not set', () => {
  const report = validateEnv(validEnv(), { mode: 'strict' });

  assert.equal(report.ok, true);
  assert.ok(report.warnings.some((item) => item.name === 'NEWSLETTER_WEBHOOK_TOKEN'));
});
