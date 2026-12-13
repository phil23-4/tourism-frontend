import test from 'node:test';
import assert from 'node:assert/strict';

import { createRateLimiter } from '../../lib/rate-limit.js';

test('createRateLimiter validates its configuration', () => {
  assert.throws(() => createRateLimiter({ windowMs: 0, max: 1 }), /positive windowMs/);
  assert.throws(() => createRateLimiter({ windowMs: 1000, max: 0 }), /positive integer max/);
  assert.throws(() => createRateLimiter({ windowMs: 1000, max: 1.5 }), /positive integer max/);
});

test('createRateLimiter allows up to max requests per window', () => {
  const check = createRateLimiter({ windowMs: 60_000, max: 2 });
  const now = 1_000_000;

  assert.deepEqual(check('ip-a', now), { limited: false, remaining: 1, retryAfterMs: 0 });
  assert.deepEqual(check('ip-a', now + 1), { limited: false, remaining: 0, retryAfterMs: 0 });

  const third = check('ip-a', now + 2);
  assert.equal(third.limited, true);
  assert.equal(third.remaining, 0);
  assert.equal(third.retryAfterMs, 60_000 - 2);
});

test('createRateLimiter isolates keys', () => {
  const check = createRateLimiter({ windowMs: 60_000, max: 1 });

  assert.equal(check('ip-a', 0).limited, false);
  assert.equal(check('ip-b', 0).limited, false);
  assert.equal(check('ip-a', 1).limited, true);
});

test('createRateLimiter forgets requests outside the window', () => {
  const check = createRateLimiter({ windowMs: 1000, max: 1 });

  assert.equal(check('ip-a', 0).limited, false);
  assert.equal(check('ip-a', 500).limited, true);
  assert.equal(check('ip-a', 1500).limited, false);
});
