// Shared MFA helpers for the admin BFF and sign-in/enrollment screens.

export const MFA_CODE_MAX_LENGTH = 64;

// The API answers some MFA mistakes (wrong password, wrong code) with 401.
// The session bridge must surface those instead of treating every 401 as an
// expired access token and clearing the admin's cookies.
export const MFA_AUTH_ERROR_CODES = Object.freeze(
  new Set([
    'MFA_CODE_INVALID',
    'MFA_CHALLENGE_INVALID',
    'MFA_CHALLENGE_EXHAUSTED',
    'MFA_NOT_ENABLED',
    'MFA_ALREADY_ENABLED',
    'MFA_SETUP_REQUIRED',
    'MFA_SETUP_EXPIRED',
    'MFA_SETUP_CONFLICT',
    'MFA_REQUIRED_BY_POLICY',
    'INVALID_PASSWORD',
  ])
);

export const MFA_ERROR_MESSAGES = Object.freeze({
  MFA_CODE_INVALID: 'That code is not correct or has already been used.',
  MFA_CHALLENGE_INVALID:
    'This verification session has expired. Sign in again to get a new challenge.',
  MFA_CHALLENGE_EXHAUSTED:
    'Too many incorrect codes. Sign in again to get a new challenge.',
  MFA_NOT_ENABLED: 'MFA is not enabled for this account.',
  MFA_ALREADY_ENABLED: 'MFA is already enabled for this account.',
  MFA_SETUP_REQUIRED: 'Start MFA setup before confirming a code.',
  MFA_SETUP_EXPIRED: 'MFA setup expired. Start the setup again.',
  MFA_SETUP_CONFLICT: 'MFA setup changed in another window. Start it again.',
  MFA_REQUIRED_BY_POLICY:
    'MFA is required for your role by the security policy and cannot be disabled.',
  INVALID_PASSWORD: 'Incorrect password.',
  MFA_ENROLLMENT_REQUIRED:
    'Set up two-factor authentication to continue using the admin.',
  ADMIN_IP_DENIED: 'Admin access is not allowed from this IP address.',
  PERMISSION_DENIED: 'This account does not have permission to do that.',
});

export function normalizeMfaCode(value) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, MFA_CODE_MAX_LENGTH);
}

export function mfaErrorMessage(errorCode, fallback) {
  return (
    MFA_ERROR_MESSAGES[errorCode] ||
    fallback ||
    'We could not complete verification. Please try again.'
  );
}

export function mfaChallengeExpiry(expiresAt) {
  if (!expiresAt) return '';

  const date = new Date(expiresAt);

  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}
