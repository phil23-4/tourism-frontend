// Shared error mapping for the account BFF routes.

import { captureException } from './monitoring.js';
import { MFA_ERROR_MESSAGES } from './mfa.js';

export function sendAccountError(
  res,
  error,
  fallback = 'We could not complete that request. Please try again.'
) {
  const status = Number.isInteger(error?.status) ? error.status : 0;
  const message = typeof error?.message === 'string' ? error.message : '';

  if (status === 400) {
    return res.status(400).json({
      ok: false,
      message: message || 'Check your details and try again.',
    });
  }

  if (status === 401) {
    const errorCode =
      typeof error?.errorCode === 'string' ? error.errorCode : undefined;

    return res.status(401).json({
      ok: false,
      message: 'Please sign in again.',
      ...(errorCode ? { errorCode } : {}),
    });
  }

  if (status === 403) {
    const errorCode =
      typeof error?.errorCode === 'string' ? error.errorCode : undefined;

    if (
      errorCode &&
      (errorCode === 'MFA_ENROLLMENT_REQUIRED' ||
        errorCode === 'ADMIN_IP_DENIED')
    ) {
      return res.status(403).json({
        ok: false,
        message: MFA_ERROR_MESSAGES[errorCode],
        errorCode,
      });
    }

    return res.status(403).json({
      ok: false,
      message: 'You do not have permission to make that change.',
      ...(errorCode ? { errorCode } : {}),
    });
  }

  if (status === 404) {
    return res.status(404).json({
      ok: false,
      message: 'We could not find that account.',
    });
  }

  if (status === 409) {
    const errorCode = error?.errorCode || '';
    const lowerMessage = message.toLowerCase();

    if (errorCode === 'EMAIL_TAKEN' || lowerMessage.includes('email')) {
      return res.status(409).json({
        ok: false,
        message: 'That email is already used by another account.',
      });
    }

    if (errorCode === 'DUPLICATE_KEY' || lowerMessage.includes('duplicate')) {
      return res.status(409).json({
        ok: false,
        message: 'That username is already taken.',
      });
    }

    return res.status(409).json({
      ok: false,
      message: 'Those details are already in use.',
    });
  }

  if (status === 429) {
    return res.status(429).json({
      ok: false,
      message: 'Too many attempts. Please try again shortly.',
    });
  }

  captureException(error, { route: 'account' });

  return res.status(502).json({ ok: false, message: fallback });
}
