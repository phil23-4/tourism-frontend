// Small guards shared by the same-origin BFF routes. Token handling itself
// stays in server-session.js; these helpers only decide whether a request may
// reach a route and how to report the common failure modes.

import { checkAuthRateLimit } from './auth-rate-limit.js';
import { getClientIp, isSameOriginRequest } from './request.js';

export function allowMethods(req, res, methods) {
  if (methods.includes(req.method)) return true;

  res.setHeader('Allow', methods.join(', '));
  res.status(405).json({ ok: false, message: 'Method not allowed' });
  return false;
}

export function requireSameOrigin(req, res) {
  if (isSameOriginRequest(req)) return true;

  res.status(403).json({ ok: false, message: 'Cross-origin request refused' });
  return false;
}

// The optional API error code lets the client distinguish an idle timeout
// (SESSION_IDLE_TIMEOUT) from a session that simply expired. Never include
// anything else from the upstream failure here.
export function sendUnauthorized(res, errorCode) {
  return res.status(401).json({
    ok: false,
    message: 'Please sign in again.',
    ...(typeof errorCode === 'string' && errorCode ? { errorCode } : {}),
  });
}

export function sendRateLimited(res, rate) {
  res.setHeader(
    'Retry-After',
    String(Math.max(1, Math.ceil((rate?.retryAfterMs || 0) / 1000)))
  );
  return res
    .status(429)
    .json({ ok: false, message: 'Too many attempts. Please try again shortly.' });
}

// Email-sending and token-consuming endpoints get their own per-IP bucket on
// top of the route's input validation.
export async function enforceAuthRateLimit(req, res, prefix) {
  const identity = `${prefix || 'auth'}:${getClientIp(req)}`;
  const rate = await checkAuthRateLimit(identity);

  if (!rate.limited) return true;

  sendRateLimited(res, rate);
  return false;
}
