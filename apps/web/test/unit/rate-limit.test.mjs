import test from 'node:test';
import assert from 'node:assert/strict';

import { createRateLimiter, resetRateLimitState } from '../../lib/rate-limit.js';

function clearRedisEnv() {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
}

test.beforeEach(() => {
  clearRedisEnv();
  resetRateLimitState();
});

test.after(clearRedisEnv);

test('createRateLimiter validates its configuration', () => {
  assert.throws(() => createRateLimiter({ windowMs: 0, max: 1 }), /positive windowMs/);
  assert.throws(() => createRateLimiter({ windowMs: 1000, max: 0 }), /positive integer max/);
  assert.throws(() => createRateLimiter({ windowMs: 1000, max: 1.5 }), /positive integer max/);
});

test('createRateLimiter allows up to max requests per window', async () => {
  const check = createRateLimiter({ windowMs: 60_000, max: 2 });
  const now = 1_000_000;

  assert.deepEqual(await check('ip-a', now), { limited: false, remaining: 1, retryAfterMs: 0 });
  assert.deepEqual(await check('ip-a', now + 1), {
    limited: false,
    remaining: 0,
    retryAfterMs: 0,
  });

  const third = await check('ip-a', now + 2);
  assert.equal(third.limited, true);
  assert.equal(third.remaining, 0);
  assert.equal(third.retryAfterMs, 60_000 - 2);
});

test('createRateLimiter isolates keys', async () => {
  const check = createRateLimiter({ windowMs: 60_000, max: 1 });

  assert.equal((await check('ip-a', 0)).limited, false);
  assert.equal((await check('ip-b', 0)).limited, false);
  assert.equal((await check('ip-a', 1)).limited, true);
});

test('createRateLimiter forgets requests outside the window', async () => {
  const check = createRateLimiter({ windowMs: 1000, max: 1 });

  assert.equal((await check('ip-a', 0)).limited, false);
  assert.equal((await check('ip-a', 500)).limited, true);
  assert.equal((await check('ip-a', 1500)).limited, false);
});

test('uses shared Redis when configured and blocks over the limit', async (t) => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://redis.example';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-token';

  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    return new Response(JSON.stringify({ result: [3, 12_000] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  });

  const check = createRateLimiter({ windowMs: 60_000, max: 2, prefix: 'test' });
  const result = await check('1.2.3.4');

  assert.deepEqual(result, { limited: true, remaining: 0, retryAfterMs: 12_000 });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://redis.example/');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer secret-token');

  const body = JSON.parse(calls[0].options.body);
  assert.equal(body[0], 'EVAL');
  assert.equal(body[2], 1);
  assert.equal(body[3], 'test:1.2.3.4');
  assert.equal(body[4], '60000');
});

test('uses shared Redis for requests under the limit', async (t) => {
  process.env.KV_REST_API_URL = 'https://kv.example';
  process.env.KV_REST_API_TOKEN = 'kv-token';

  t.mock.method(globalThis, 'fetch', async () =>
    new Response(JSON.stringify({ result: [1, 60_000] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  );

  const check = createRateLimiter({ windowMs: 60_000, max: 3 });

  assert.deepEqual(await check('ip'), { limited: false, remaining: 2, retryAfterMs: 0 });
});

test('falls back to memory when Redis errors', async (t) => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://redis.example';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-token';

  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('connection refused');
  });

  const check = createRateLimiter({ windowMs: 60_000, max: 2 });

  assert.equal((await check('ip-a', 0)).limited, false);
  assert.equal((await check('ip-a', 1)).limited, false);
  assert.equal((await check('ip-a', 2)).limited, true);
});

test('falls back to memory when Redis returns an error status', async (t) => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://redis.example';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-token';

  t.mock.method(globalThis, 'fetch', async () => new Response('nope', { status: 500 }));

  const check = createRateLimiter({ windowMs: 60_000, max: 1 });

  assert.equal((await check('ip-a', 0)).limited, false);
  assert.equal((await check('ip-a', 1)).limited, true);
});
