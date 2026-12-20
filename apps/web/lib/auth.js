import { ApiError } from '@visit-zimbabwe/shared/api';
import { getCookie, removeCookie } from './cookies.js';

export const AUTH_EVENT = 'auth-change';

const USER_COOKIE = 'user';

function emitAuthChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_EVENT));
  }
}

// Auth is handled by the same-origin BFF routes under /api/session. Tokens live
// in HttpOnly cookies and are never readable by browser JavaScript.
async function postSession(path, body) {
  let response;

  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body || {}),
      credentials: 'same-origin',
    });
  } catch (error) {
    throw new ApiError(
      'Network error. Please check your connection and try again.',
      0,
      'NETWORK_ERROR'
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      payload?.message || `Request failed with status ${response.status}`,
      response.status,
      payload?.errorCode
    );
  }

  return payload;
}

export async function login(email, password) {
  const data = await postSession('/api/session/login', { email, password });

  if (!data?.mfaRequired && data?.user) emitAuthChange();

  return data || null;
}

export async function verifyMfa(mfaToken, code) {
  const data = await postSession('/api/session/mfa/verify', {
    mfaToken,
    code,
  });
  emitAuthChange();
  return data?.user || null;
}

export async function register({ username, email, password }) {
  const data = await postSession('/api/session/register', { username, email, password });

  // The API deliberately answers 202 without tokens: the address may be new,
  // already registered, or awaiting restoration, and the follow-up email tells
  // the owner which. Compatible with an older API that still signs in directly.
  if (data?.user) emitAuthChange();

  return {
    user: data?.user || null,
    checkEmail: Boolean(data?.checkEmail) || !data?.user,
    message: data?.message || '',
  };
}

export async function logout() {
  try {
    await postSession('/api/session/logout', {});
  } catch (error) {
    // Local sign-out still completes even if the request fails.
  } finally {
    // The server clears all three cookies; drop the UI-only cookie here too so
    // a network failure cannot leave the navbar looking signed in.
    removeCookie(USER_COOKIE);
    emitAuthChange();
  }
}

// Non-sensitive profile data used to render the signed-in state.
export function getSessionUser() {
  const raw = getCookie(USER_COOKIE);

  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch (error) {
    return null;
  }
}

export function isAuthenticated() {
  return Boolean(getSessionUser());
}
