// Small in-process sliding-window rate limiter.
//
// This is a best-effort guard: serverless/edge instances each keep their own
// memory, so it raises the cost of a naive spam script but is not a global
// quota. Swap in a shared store (Upstash/KV) if abuse becomes real.

export function createRateLimiter({ windowMs, max, maxKeys = 5000 }) {
  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new Error('createRateLimiter requires a positive windowMs');
  }
  if (!Number.isInteger(max) || max <= 0) {
    throw new Error('createRateLimiter requires a positive integer max');
  }

  const hits = new Map();

  function prune(now) {
    if (hits.size <= maxKeys) return;

    for (const [key, timestamps] of hits) {
      const last = timestamps[timestamps.length - 1];
      if (!last || now - last >= windowMs) hits.delete(key);
    }
  }

  return function checkRateLimit(key, now = Date.now()) {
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
