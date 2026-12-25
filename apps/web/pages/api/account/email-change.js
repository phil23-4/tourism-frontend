import { validateEmailChangeRequest } from '../../../lib/account.js';
import { sendAccountError } from '../../../lib/server-account.js';
import {
  allowMethods,
  requireSameOrigin,
  sendRateLimited,
  sendUnauthorized,
} from '../../../lib/server-bff.js';
import { createServerSession } from '../../../lib/server-session.js';

function pendingState(payload) {
  return {
    pendingEmail: payload?.pendingEmail || null,
    requestedAt: payload?.requestedAt || null,
    expiresAt: payload?.expiresAt || null,
  };
}

function reauthenticationMessage(error) {
  if (error?.errorCode === 'INVALID_PASSWORD') {
    return 'Your current password is incorrect.';
  }

  if (error?.errorCode === 'MFA_CODE_INVALID') {
    return 'That authentication code is incorrect or has already been used.';
  }

  if (error?.errorCode === 'MFA_CODE_REQUIRED') {
    return 'Enter an authentication code from your authenticator app.';
  }

  return '';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET', 'POST', 'DELETE'])) return;

  if (req.method !== 'GET' && !requireSameOrigin(req, res)) return;

  const session = createServerSession(req, res);

  if (req.method === 'GET') {
    try {
      const result = await session.request('/v1/auth/email-change');

      if (!result.ok) return sendUnauthorized(res, result.errorCode);

      return res.status(200).json({
        ok: true,
        ...pendingState(result.data),
      });
    } catch (error) {
      return sendAccountError(
        res,
        error,
        'We could not load your pending email change. Please try again.'
      );
    }
  }

  if (req.method === 'DELETE') {
    try {
      const result = await session.request('/v1/auth/email-change', {
        method: 'DELETE',
      });

      if (!result.ok) return sendUnauthorized(res, result.errorCode);

      return res.status(200).json({ ok: true });
    } catch (error) {
      return sendAccountError(
        res,
        error,
        'We could not cancel that email change. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : null;

  if (!body) {
    return res.status(400).json({ ok: false, message: 'Invalid request body' });
  }

  const validation = validateEmailChangeRequest(body);

  if (!validation.valid) {
    return res.status(400).json({
      ok: false,
      message:
        Object.values(validation.errors)[0] ||
        'Check the email change details and try again.',
      errors: validation.errors,
    });
  }

  try {
    const result = await session.request('/v1/auth/email-change', {
      method: 'POST',
      body: validation.value,
    });

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    return res.status(202).json({
      ok: true,
      ...pendingState(result.data),
    });
  } catch (error) {
    const reauth = reauthenticationMessage(error);

    if (reauth) {
      return res.status(400).json({
        ok: false,
        message: reauth,
        errorCode: error.errorCode,
      });
    }

    if (error?.status === 429) {
      return sendRateLimited(res, { retryAfterMs: 60_000 });
    }

    if (error?.status === 409 && error?.errorCode === 'EMAIL_TAKEN') {
      return res.status(409).json({
        ok: false,
        message: 'That email is already used by another account.',
        errorCode: 'EMAIL_TAKEN',
      });
    }

    return sendAccountError(
      res,
      error,
      'We could not request that email change. Please try again.'
    );
  }
}
