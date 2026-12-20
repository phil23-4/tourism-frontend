// Shared helpers for sending a signed-out visitor back to sign-in with a clear
// reason. Kept free of server imports so both client components and server
// routes can use it.

import { MFA_AUTH_ERROR_CODES } from './mfa.js';

export const SESSION_IDLE = 'idle';
export const SESSION_EXPIRED = 'expired';

// A 401 from the API is usually the end of the session. The MFA and password
// checks also answer 401, but those are inline form errors, not a sign-out.
export function isSessionExpiredError(error) {
  if (!error || error.status !== 401) return false;
  if (error.errorCode && MFA_AUTH_ERROR_CODES.has(error.errorCode)) return false;
  return true;
}

// Maps an API/BFF failure to the `?session=` value the login page understands.
// `SESSION_IDLE_TIMEOUT` gets its own copy; every other lost session is shown
// as a plain expiry.
export function sessionNoticeFromError(error) {
  if (!isSessionExpiredError(error)) return '';

  return error.errorCode === 'SESSION_IDLE_TIMEOUT'
    ? SESSION_IDLE
    : SESSION_EXPIRED;
}

export function safeNextPath(value, fallback = '/') {
  if (typeof value !== 'string') return fallback;
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return fallback;
  }
  return value;
}

// Builds `/login?session=<reason>&next=<path>` without ever letting a caller
// pass an off-site destination or an unknown notice through.
export function signInPath(next, reason) {
  const params = new URLSearchParams();

  if (reason === SESSION_IDLE || reason === SESSION_EXPIRED) {
    params.set('session', reason);
  }

  if (next) params.set('next', safeNextPath(next));

  const query = params.toString();
  return query ? `/login?${query}` : '/login';
}

export function sessionNoticeCopy(reason) {
  if (reason === SESSION_IDLE) {
    return 'You were signed out after a period of inactivity. Sign in again to continue.';
  }

  if (reason === SESSION_EXPIRED) {
    return 'Your session has expired. Sign in again to continue.';
  }

  return '';
}
