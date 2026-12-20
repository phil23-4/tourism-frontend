// Server-only helpers for the public support BFF routes.
//
// Support is optional-auth: guests have no session cookies and instead carry
// their emailed receipt token in X-Support-Access-Token. Signed-in travellers
// use the normal HttpOnly session (with refresh) and are linked to the ticket.
// Only the witness header above (and the bearer/cookies already handled by
// server-session) is ever forwarded to the API.

import { apiRequest } from '@visit-zimbabwe/shared/api';
import { captureException } from './monitoring.js';
import { createServerSession } from './server-session.js';
import { readSession } from './session.js';
import {
  SUPPORT_ACCESS_TOKEN_HEADER,
  parseSupportAccessTokenHeader,
} from './support.js';

export function supportError(status, message, errorCode) {
  const error = new Error(message);
  error.status = status;
  if (errorCode) error.errorCode = errorCode;
  return error;
}

export function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

export function hasSupportSession(req) {
  const session = readSession(req);
  return Boolean(session.accessToken || session.refreshToken);
}

function supportRequestOptions(req, options) {
  const access = parseSupportAccessTokenHeader(
    req?.headers?.['x-support-access-token']
  );

  if (!access.valid) {
    throw supportError(400, 'That support access link is not valid.');
  }

  const headers = { ...(options.headers || {}) };
  if (access.token) headers[SUPPORT_ACCESS_TOKEN_HEADER] = access.token;

  return { options: { ...options, headers }, token: access.token };
}

// Used by ticket creation: optional auth only. Guests call the API without a
// bearer token; signed-in users go through the refresh-capable session bridge.
export async function requestSupportApi(req, res, path, options = {}) {
  const request = supportRequestOptions(req, options);
  const session = readSession(req);

  if (session.accessToken || session.refreshToken) {
    const serverSession = createServerSession(req, res);
    const result = await serverSession.request(path, request.options);

    if (result.ok) return result.data;

    throw supportError(401, 'Please sign in again.');
  }

  return apiRequest(path, request.options);
}

// Used by ticket reads and replies: a session or a guest access token is
// required. A supplied but unusable session (for example an expired cookie on
// a shared browser) falls back to the guest token when one is present.
export async function requestSupportThread(req, res, path, options = {}) {
  const request = supportRequestOptions(req, options);
  const session = readSession(req);
  const hasSession = Boolean(session.accessToken || session.refreshToken);

  if (!hasSession && !request.token) {
    // Match the API's deliberately indistinguishable response for unknown
    // tickets and missing/expired guest tokens.
    throw supportError(
      404,
      'Support ticket not found',
      'SUPPORT_TICKET_NOT_FOUND'
    );
  }

  if (hasSession) {
    const serverSession = createServerSession(req, res);
    const result = await serverSession.request(path, request.options);

    if (result.ok) return result.data;
    if (!request.token) throw supportError(401, 'Please sign in again.');
  }

  return apiRequest(path, request.options);
}

export function sendSupportError(
  res,
  error,
  fallback = 'We could not complete that support request. Please try again.'
) {
  const status = Number.isInteger(error?.status) ? error.status : 0;
  const message = typeof error?.message === 'string' ? error.message : '';
  const errorCode =
    typeof error?.errorCode === 'string' && error.errorCode
      ? error.errorCode
      : undefined;

  if (status === 400) {
    return res.status(400).json({
      ok: false,
      message: message || 'Check your details and try again.',
      ...(errorCode ? { errorCode } : {}),
    });
  }

  if (status === 401) {
    return res.status(401).json({ ok: false, message: 'Please sign in again.' });
  }

  if (status === 403) {
    return res.status(403).json({
      ok: false,
      message: message || 'You do not have permission to do that.',
      ...(errorCode ? { errorCode } : {}),
    });
  }

  if (status === 404) {
    return res.status(404).json({
      ok: false,
      message: message || 'Support ticket not found',
      errorCode: errorCode || 'SUPPORT_TICKET_NOT_FOUND',
    });
  }

  if (status === 409) {
    return res.status(409).json({
      ok: false,
      message: message || 'This support ticket is closed.',
      errorCode: errorCode || 'SUPPORT_TICKET_CLOSED',
    });
  }

  if (status === 429) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({
      ok: false,
      message:
        'You’ve reached the support request limit. Please wait a little and try again.',
      errorCode: 'SUPPORT_RATE_LIMITED',
    });
  }

  captureException(error, { route: 'support' });

  return res.status(502).json({ ok: false, message: fallback });
}
