import { ApiError } from '@visit-zimbabwe/shared/api';
import { getCookie, removeCookie } from './cookies.js';

export const ADMIN_AUTH_EVENT = 'admin-auth-change';

const USER_COOKIE = 'admin_user';

function emitAdminAuthChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
  }
}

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

export async function adminLogin(email, password) {
  const data = await postSession('/api/session/login', { email, password });
  emitAdminAuthChange();
  return data?.user || null;
}

export async function adminLogout() {
  try {
    await postSession('/api/session/logout', {});
  } catch (error) {
    // Local sign-out still completes even if the request fails.
  } finally {
    removeCookie(USER_COOKIE);
    emitAdminAuthChange();
  }
}

export function getAdminUser() {
  const raw = getCookie(USER_COOKIE);

  if (!raw) return null;

  try {
    const user = JSON.parse(raw);
    return user?.role === 'admin' ? user : null;
  } catch (error) {
    return null;
  }
}
