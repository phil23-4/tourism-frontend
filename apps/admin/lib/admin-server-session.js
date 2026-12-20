// Server-side bridge between the admin's HttpOnly cookies and the API.
//
// Page guards and future admin BFF routes use this to call the API with the
// admin access token. When the access token has expired, the refresh token is
// swapped once per request. The API remains the authority on the admin role:
// callers must still check the returned user.

import { ApiError, apiRequest, apiUrl } from '@visit-zimbabwe/shared/api';
import {
  clearAdminSessionCookies,
  readAdminSession,
  setAdminSessionCookies,
} from './admin-session.js';
import { MFA_AUTH_ERROR_CODES } from './mfa.js';

export function createAdminServerSession(req, res) {
  const initial = readAdminSession(req);
  let accessToken = initial.accessToken;
  let refreshToken = initial.refreshToken;
  let refreshAttempted = false;
  let cleared = false;

  function clear() {
    accessToken = null;
    refreshToken = null;

    if (!cleared) {
      cleared = true;
      clearAdminSessionCookies(res);
    }
  }

  async function refreshTokens() {
    if (refreshAttempted) {
      clear();
      return false;
    }

    refreshAttempted = true;

    if (!refreshToken) {
      clear();
      return false;
    }

    try {
      const data = await apiRequest('/v1/auth/refresh-tokens', {
        method: 'POST',
        body: { refreshToken },
      });
      const nextAccessToken = data?.access?.token;
      const nextRefreshToken = data?.refresh?.token;

      if (!nextAccessToken || !nextRefreshToken) {
        throw new Error('The API returned an unexpected refresh response');
      }

      accessToken = nextAccessToken;
      refreshToken = nextRefreshToken;
      setAdminSessionCookies(res, { accessToken, refreshToken });
      return true;
    } catch (error) {
      // A rejected refresh means the session is gone. A network/5xx outage is
      // different: keep the cookies so the admin can retry in a moment.
      if (error?.status === 400 || error?.status === 401) {
        clear();
        return false;
      }

      throw error;
    }
  }

  async function request(path, options = {}) {
    if (!accessToken && !(await refreshTokens())) {
      return { ok: false, unauthorized: true };
    }

    try {
      const data = await apiRequest(path, { ...options, token: accessToken });
      return { ok: true, data };
    } catch (error) {
      if (error?.status !== 401 || MFA_AUTH_ERROR_CODES.has(error?.errorCode)) {
        throw error;
      }

      if (!(await refreshTokens())) {
        return { ok: false, unauthorized: true };
      }

      try {
        const data = await apiRequest(path, { ...options, token: accessToken });
        return { ok: true, data };
      } catch (retryError) {
        if (
          retryError?.status === 401 &&
          !MFA_AUTH_ERROR_CODES.has(retryError?.errorCode)
        ) {
          clear();
          return { ok: false, unauthorized: true };
        }

        throw retryError;
      }
    }
  }

  // Raw counterpart to request() for binary responses (for example a CSV
  // export download). It uses the same access token and the same single
  // refresh retry, but never parses a successful body: the caller receives the
  // fetch Response and decides how to stream it. Only a 401 is inspected (via a
  // cloned JSON body) to distinguish an expired token from an MFA error.
  async function rawFetch(path, options, token) {
    const { headers = {}, ...rest } = options;

    try {
      return await fetch(apiUrl(path), {
        ...rest,
        headers: {
          ...headers,
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (error) {
      throw new ApiError(
        `Network error calling ${apiUrl(path)}: ${error.message}`,
        0,
        'NETWORK_ERROR'
      );
    }
  }

  async function errorCodeFromResponse(response) {
    const contentType = response.headers?.get?.('content-type') || '';

    if (!contentType.includes('application/json')) return undefined;

    try {
      const payload = await response.clone().json();
      return typeof payload?.errorCode === 'string'
        ? payload.errorCode
        : undefined;
    } catch (error) {
      return undefined;
    }
  }

  async function discardResponse(response) {
    try {
      if (response?.body && typeof response.body.cancel === 'function') {
        await response.body.cancel();
      }
    } catch (error) {
      // The failed response body is irrelevant once it is being retried.
    }
  }

  async function requestRaw(path, options = {}) {
    if (!accessToken && !(await refreshTokens())) {
      return { ok: false, unauthorized: true };
    }

    let response = await rawFetch(path, options, accessToken);

    if (response.status !== 401) return { ok: true, response };

    const errorCode = await errorCodeFromResponse(response);

    if (MFA_AUTH_ERROR_CODES.has(errorCode)) return { ok: true, response };

    await discardResponse(response);

    if (!(await refreshTokens())) {
      return { ok: false, unauthorized: true };
    }

    response = await rawFetch(path, options, accessToken);

    if (response.status !== 401) return { ok: true, response };

    const retryErrorCode = await errorCodeFromResponse(response);

    if (MFA_AUTH_ERROR_CODES.has(retryErrorCode)) {
      return { ok: true, response };
    }

    await discardResponse(response);
    clear();
    return { ok: false, unauthorized: true };
  }

  return { request, requestRaw, user: initial.user };
}
