// Server-only response mapping for the client MFA BFF routes.

import { MFA_ERROR_MESSAGES, mfaErrorMessage } from './mfa.js';

const MFA_STATUS_CODES = Object.freeze({
  INVALID_PASSWORD: 401,
  MFA_CODE_INVALID: 401,
  MFA_CHALLENGE_INVALID: 401,
  MFA_CHALLENGE_EXHAUSTED: 401,
  MFA_SETUP_REQUIRED: 400,
  MFA_SETUP_EXPIRED: 400,
  MFA_ALREADY_ENABLED: 409,
  MFA_NOT_ENABLED: 409,
  MFA_SETUP_CONFLICT: 409,
  MFA_REQUIRED_BY_POLICY: 409,
  MFA_ENROLLMENT_REQUIRED: 403,
  ADMIN_IP_DENIED: 403,
  PERMISSION_DENIED: 403,
});

export function sendMfaError(res, error, fallback) {
  const errorCode =
    typeof error?.errorCode === 'string' ? error.errorCode : undefined;

  if (errorCode && Object.prototype.hasOwnProperty.call(MFA_ERROR_MESSAGES, errorCode)) {
    return res.status(MFA_STATUS_CODES[errorCode] || 400).json({
      ok: false,
      message: mfaErrorMessage(errorCode),
      errorCode,
    });
  }

  if (error?.status === 429) {
    return res.status(429).json({
      ok: false,
      message: 'Too many attempts. Try again shortly.',
    });
  }

  if (error?.status === 401) {
    const errorCode =
      typeof error?.errorCode === 'string' ? error.errorCode : undefined;

    return res.status(401).json({
      ok: false,
      message: 'Please sign in again.',
      ...(errorCode ? { errorCode } : {}),
    });
  }

  // eslint-disable-next-line no-console
  console.error('Client MFA request failed', error);
  return res.status(502).json({
    ok: false,
    message: fallback || 'We could not complete verification. Please try again.',
  });
}
