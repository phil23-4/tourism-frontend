import Cookies from 'js-cookie';
import { ApiError, apiRequest } from './api';

export const AUTH_EVENT = 'auth-change';

const ACCESS_COOKIE = 'jwt';
const REFRESH_COOKIE = 'refresh';
const USER_COOKIE = 'user';

// js-cookie expects days. The API defaults are 30 minutes / 30 days.
const ACCESS_TOKEN_DAYS = 1 / 48;
const REFRESH_TOKEN_DAYS = 30;

function emitAuthChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_EVENT));
  }
}

function saveSession({ access, refresh }, user) {
  Cookies.set(ACCESS_COOKIE, access.token, {
    expires: ACCESS_TOKEN_DAYS,
    sameSite: 'lax',
  });
  Cookies.set(REFRESH_COOKIE, refresh.token, {
    expires: REFRESH_TOKEN_DAYS,
    sameSite: 'lax',
  });

  if (user) {
    Cookies.set(
      USER_COOKIE,
      JSON.stringify({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      }),
      { expires: REFRESH_TOKEN_DAYS, sameSite: 'lax' }
    );
  }

  emitAuthChange();
}

export function clearSession() {
  Cookies.remove(ACCESS_COOKIE);
  Cookies.remove(REFRESH_COOKIE);
  Cookies.remove(USER_COOKIE);
  emitAuthChange();
}

export function getTokens() {
  return {
    accessToken: Cookies.get(ACCESS_COOKIE) || null,
    refreshToken: Cookies.get(REFRESH_COOKIE) || null,
  };
}

export function getSessionUser() {
  const raw = Cookies.get(USER_COOKIE);

  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch (error) {
    return null;
  }
}

export function isAuthenticated() {
  const { accessToken, refreshToken } = getTokens();
  return Boolean(accessToken || refreshToken);
}

export async function login(email, password) {
  const data = await apiRequest('/v1/auth/login', {
    method: 'POST',
    body: { email, password },
  });

  saveSession(data.tokens, data.user);
  return data.user;
}

export async function register({ username, email, password }) {
  const data = await apiRequest('/v1/auth/register', {
    method: 'POST',
    body: { username, email, password },
  });

  saveSession(data.tokens, data.user);
  return data.user;
}

export async function refreshSession() {
  const { refreshToken } = getTokens();

  if (!refreshToken) {
    throw new ApiError('Please sign in again', 401, 'UNAUTHORIZED');
  }

  // The refresh endpoint returns { access, refresh }, not { tokens }.
  const tokens = await apiRequest('/v1/auth/refresh-tokens', {
    method: 'POST',
    body: { refreshToken },
  });

  saveSession(tokens);
  return tokens.access.token;
}

export async function logout() {
  const { refreshToken } = getTokens();

  try {
    if (refreshToken) {
      await apiRequest('/v1/auth/logout', {
        method: 'POST',
        body: { refreshToken },
      });
    }
  } catch (error) {
    // The token may already be rotated or expired; local cleanup still wins.
  } finally {
    clearSession();
  }
}

let refreshPromise = null;

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = refreshSession().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

/**
 * Call a protected endpoint with the stored access token. On a 401 the
 * refresh token is rotated once and the original request is retried.
 */
export async function authenticatedRequest(path, options = {}) {
  let { accessToken } = getTokens();

  if (!accessToken) {
    const { refreshToken } = getTokens();

    if (!refreshToken) {
      throw new ApiError('Please sign in', 401, 'UNAUTHORIZED');
    }

    try {
      accessToken = await refreshAccessToken();
    } catch (refreshError) {
      clearSession();
      throw new ApiError('Please sign in', 401, 'UNAUTHORIZED');
    }
  }

  try {
    return await apiRequest(path, { ...options, token: accessToken });
  } catch (error) {
    if (error.status !== 401) throw error;

    let nextAccessToken;

    try {
      nextAccessToken = await refreshAccessToken();
    } catch (refreshError) {
      clearSession();
      throw error;
    }

    return apiRequest(path, { ...options, token: nextAccessToken });
  }
}
