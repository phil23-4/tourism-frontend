// Shared guard and response helpers for same-origin admin BFF routes.
//
// The page guard in admin-page.js protects rendered pages. This module protects
// every /api/admin/* route. It always resolves the caller through /v1/users/me
// instead of trusting the browser-readable admin_user cookie, and it maps
// upstream failures into responses that are safe to show to an operator.

import {
  clearAdminSessionCookies,
  hasAdminSession,
  readAdminSession,
  toAdminUser,
} from './admin-session.js';
import { createAdminServerSession } from './admin-server-session.js';
import { MFA_AUTH_ERROR_CODES, mfaErrorMessage } from './mfa.js';
import { isSameOriginRequest } from './request.js';

export class AdminBffError extends Error {
  constructor(message, status = 500, errorCode, errors, details) {
    super(message);
    this.name = 'AdminBffError';
    this.status = status;

    if (errorCode) this.errorCode = errorCode;
    if (errors) this.errors = errors;
    if (details !== undefined) this.details = details;
  }
}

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

export function sendRateLimited(res, rate) {
  res.setHeader(
    'Retry-After',
    String(Math.max(1, Math.ceil((rate?.retryAfterMs || 0) / 1000)))
  );

  return res
    .status(429)
    .json({ ok: false, message: 'Too many requests. Please try again shortly.' });
}

export function sendAdminError(
  res,
  error,
  fallback = 'We could not complete that request. Please try again.'
) {
  const status = Number.isInteger(error?.status) ? error.status : 0;
  const message = typeof error?.message === 'string' ? error.message.trim() : '';
  const errorCode =
    typeof error?.errorCode === 'string' && error.errorCode
      ? error.errorCode
      : undefined;
  const errors =
    error?.errors && typeof error.errors === 'object' ? error.errors : undefined;
  // Structured upstream error data (for example reconciliation CSV row
  // errors) is passed through unchanged for handled 4xx responses. It is
  // never included in the generic 502 response below.
  const upstreamDetails =
    error?.details && typeof error.details === 'object'
      ? error.details
      : undefined;

  const details = {
    ...(errorCode ? { errorCode } : {}),
    ...(errors ? { errors } : {}),
    ...(upstreamDetails ? { details: upstreamDetails } : {}),
  };

  // Some step-up checks (wrong current password or MFA code) arrive as 401.
  // They are invalid input, not an expired admin session: keep the cookies
  // and return the credential-specific message.
  if (status === 401 && MFA_AUTH_ERROR_CODES.has(errorCode)) {
    return res.status(400).json({
      ok: false,
      message: mfaErrorMessage(errorCode, message || 'Check your credentials and try again.'),
      errorCode,
    });
  }

  if (status === 400) {
    return res.status(400).json({
      ok: false,
      message: message || 'Check the request and try again.',
      ...details,
    });
  }

  if (status === 401) {
    clearAdminSessionCookies(res);
    return res.status(401).json({ ok: false, message: 'Please sign in again.' });
  }

  if (status === 403) {
    return res.status(403).json({
      ok: false,
      message: message || 'This account does not have permission to do that.',
      ...details,
    });
  }

  if (status === 404) {
    return res.status(404).json({
      ok: false,
      message: message || 'We could not find that record.',
      ...details,
    });
  }

  if (status === 409) {
    return res.status(409).json({
      ok: false,
      message: message || 'That action is not available in the current state.',
      ...details,
    });
  }

  if (status === 413) {
    return res.status(413).json({
      ok: false,
      message: message || 'That upload is too large.',
      ...details,
    });
  }

  if (status === 415) {
    return res.status(415).json({
      ok: false,
      message: message || 'That file type is not supported.',
      ...details,
    });
  }

  if (status === 429) {
    return res
      .status(429)
      .json({ ok: false, message: 'Too many requests. Please try again shortly.' });
  }

  // eslint-disable-next-line no-console
  console.error('Admin BFF request failed', error);

  return res.status(502).json({ ok: false, message: fallback });
}

async function resolveAdminSession(req, res) {
  const session = createAdminServerSession(req, res);
  let result;

  try {
    result = await session.request('/v1/users/me');
  } catch (error) {
    if (error?.errorCode === 'MFA_ENROLLMENT_REQUIRED') {
      throw new AdminBffError(
        mfaErrorMessage('MFA_ENROLLMENT_REQUIRED'),
        403,
        'MFA_ENROLLMENT_REQUIRED'
      );
    }

    if (error?.errorCode === 'ADMIN_IP_DENIED') {
      throw new AdminBffError(
        mfaErrorMessage('ADMIN_IP_DENIED'),
        403,
        'ADMIN_IP_DENIED'
      );
    }

    if (error?.status === 401) {
      throw new AdminBffError('Please sign in again.', 401);
    }

    throw new AdminBffError(
      'We could not verify your admin session. Please try again.',
      502
    );
  }

  if (!result.ok) {
    throw new AdminBffError('Please sign in again.', 401);
  }

  const admin = toAdminUser(result.data?.user);

  if (!admin) {
    // The account is signed in but is no longer an administrator. Drop the
    // admin session so a stale cookie cannot keep trying to use admin routes.
    clearAdminSessionCookies(res);
    throw new AdminBffError(
      'This account does not have administrator access.',
      403,
      'NOT_ADMIN'
    );
  }

  return { session, admin };
}

// Session guard for the MFA enrollment endpoints. These routes must remain
// callable while /v1/users/me is blocked with MFA_ENROLLMENT_REQUIRED, so they
// verify that a token-backed session exists from the HttpOnly cookies and that
// the signed-in role is the built-in administrator. The API still authenticates
// the token and restricts every request to the token's own account.
export async function requireAdminMfaSession(req, res, { methods } = {}) {
  res.setHeader('Cache-Control', 'no-store');

  if (methods && !allowMethods(req, res, methods)) return null;

  if (
    req.method !== 'GET' &&
    req.method !== 'HEAD' &&
    !requireSameOrigin(req, res)
  ) {
    return null;
  }

  const initial = readAdminSession(req);
  const admin = toAdminUser(initial.user);

  if (!admin || !hasAdminSession(initial)) {
    clearAdminSessionCookies(res);
    res.status(401).json({ ok: false, message: 'Please sign in again.' });
    return null;
  }

  return { session: createAdminServerSession(req, res), admin };
}

// Guard for every /api/admin/* route. Returns `{ session, admin }`, or `null`
// after writing an error response. State-changing methods are automatically
// checked for a same-origin request.
export async function requireAdminApi(req, res, { methods } = {}) {
  res.setHeader('Cache-Control', 'no-store');

  if (methods && !allowMethods(req, res, methods)) return null;

  if (
    req.method !== 'GET' &&
    req.method !== 'HEAD' &&
    !requireSameOrigin(req, res)
  ) {
    return null;
  }

  try {
    return await resolveAdminSession(req, res);
  } catch (error) {
    sendAdminError(
      res,
      error,
      'We could not verify your admin session. Please try again.'
    );
    return null;
  }
}

// Forward one authenticated API call through the guarded session. The session
// already refreshes an expired access token once; a missing session becomes a
// 401 instead of an ambiguous API failure.
export async function callAdminApi(session, path, options = {}) {
  const result = await session.request(path, options);

  if (!result.ok) {
    throw new AdminBffError('Please sign in again.', 401);
  }

  return result.data;
}
