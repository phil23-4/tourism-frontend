// Durable, pluggable rate limiting.
//
// Configure Upstash Redis (or Vercel KV, which exposes the same REST API) and
// the limiter becomes shared across serverless instances. Without it — or if
// Redis is momentarily unreachable — it falls back to an in-process window so
// the site keeps working.

const REDIS_TIMEOUT_MS = 1500;
const REDIS_DOWN_COOLDOWN_MS = 30_000;

// Atomic increment + first-hit expiry, returning [count, ttlMs].
const LUA_SCRIPT = `local c = redis.call('INCR', KEYS[1])
if c == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
local ttl = redis.call('PTTL', KEYS[1])
return {c, ttl}`;

let redisDownUntil = 0;
let warnedOnce = false;

function readRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (!url || !token) return null;

  return { url: url.replace(/\/+$/, ''), token };
}

function warnRedisOnce(error) {
  if (warnedOnce) return;
  warnedOnce = true;
  // eslint-disable-next-line no-console
  console.warn(`[rate-limit] Redis unavailable; using the in-memory fallback: ${error.message}`);
}

async function redisHit(key, { windowMs, max }) {
  const config = readRedisConfig();

  if (!config || Date.now() < redisDownUntil) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REDIS_TIMEOUT_MS);

  try {
    const response = await fetch(`${config.url}/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['EVAL', LUA_SCRIPT, 1, key, String(windowMs)]),
      signal: controller.signal,
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const payload = await response.json();
    const [rawCount, rawTtl] = Array.isArray(payload?.result) ? payload.result : [];
    const count = Number(rawCount);
    const ttl = Number(rawTtl);

    if (!Number.isFinite(count)) throw new Error('unexpected Redis response');

    if (count > max) {
      return {
        limited: true,
        remaining: 0,
        retryAfterMs: ttl > 0 ? ttl : windowMs,
      };
    }

    return { limited: false, remaining: Math.max(0, max - count), retryAfterMs: 0 };
  } catch (error) {
    redisDownUntil = Date.now() + REDIS_DOWN_COOLDOWN_MS;
    warnRedisOnce(error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function createMemoryStore({ windowMs, max, maxKeys }) {
  const hits = new Map();

  function prune(now) {
    if (hits.size <= maxKeys) return;

    for (const [key, timestamps] of hits) {
      const last = timestamps[timestamps.length - 1];
      if (!last || now - last >= windowMs) hits.delete(key);
    }
  }

  return function memoryHit(key, now) {
    const timestamps = (hits.get(key) || []).filter((at) => now - at < windowMs);

    if (timestamps.length >= max) {
      hits.set(key, timestamps);
      return {
        limited: true,
        remaining: 0,
        retryAfterMs: Math.max(0, windowMs - (now - timestamps[0])),
      };
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    prune(now);

    return { limited: false, remaining: max - timestamps.length, retryAfterMs: 0 };
  };
}

export function createRateLimiter({ windowMs, max, prefix = 'rl', maxKeys = 5000 }) {
  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new Error('createRateLimiter requires a positive windowMs');
  }
  if (!Number.isInteger(max) || max <= 0) {
    throw new Error('createRateLimiter requires a positive integer max');
  }

  const memoryHit = createMemoryStore({ windowMs, max, maxKeys });

  return async function checkRateLimit(key, now = Date.now()) {
    const namespaced = `${prefix}:${key}`;
    const shared = await redisHit(namespaced, { windowMs, max });

    return shared || memoryHit(namespaced, now);
  };
}

// Test helper: clear the Redis cooldown/once flags between cases.
export function resetRateLimitState() {
  redisDownUntil = 0;
  warnedOnce = false;
}
