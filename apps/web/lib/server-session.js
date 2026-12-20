// Server-side bridge between the HttpOnly session cookies and the API.
//
// Route handlers never see the API tokens in the browser. When an access token
// has expired, this helper swaps the refresh token once per request and
// retries the call, so the profile page keeps working without a sign-in flash.

import { apiRequest } from '@visit-zimbabwe/shared/api';
import { MFA_AUTH_ERROR_CODES } from './mfa.js';
import { clearSessionCookies, readSession, setSessionCookies } from './session.js';

export function createServerSession(req, res) {
  const initial = readSession(req);
  let accessToken = initial.accessToken;
  let refreshToken = initial.refreshToken;
  let refreshAttempted = false;
  let cleared = false;
  let unauthorizedErrorCode = '';

  function clear() {
    accessToken = null;
    refreshToken = null;

    if (!cleared) {
      cleared = true;
      clearSessionCookies(res);
    }
  }

  function unauthorized() {
    return {
      ok: false,
      unauthorized: true,
      ...(unauthorizedErrorCode ? { errorCode: unauthorizedErrorCode } : {}),
    };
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
      setSessionCookies(res, { accessToken, refreshToken });
      return true;
    } catch (error) {
      // A rejected refresh means the session is gone. A network/5xx outage is
      // different: keep the cookies so the user can retry in a moment.
      if (error?.status === 400 || error?.status === 401) {
        // Remember why the API ended the session (for example
        // SESSION_IDLE_TIMEOUT) so the BFF can send the visitor back to
        // sign-in with the right explanation. Token material never leaves
        // this module.
        if (typeof error?.errorCode === 'string' && error.errorCode) {
          unauthorizedErrorCode = error.errorCode;
        }
        clear();
        return false;
      }

      throw error;
    }
  }

  async function request(path, options = {}) {
    if (!accessToken && !(await refreshTokens())) {
      return unauthorized();
    }

    try {
      const data = await apiRequest(path, { ...options, token: accessToken });
      return { ok: true, data };
    } catch (error) {
      if (error?.status !== 401 || MFA_AUTH_ERROR_CODES.has(error?.errorCode)) {
        throw error;
      }

      if (typeof error?.errorCode === 'string' && error.errorCode) {
        unauthorizedErrorCode = error.errorCode;
      }

      if (!(await refreshTokens())) {
        return unauthorized();
      }

      // The refresh worked, so any earlier reason is stale.
      unauthorizedErrorCode = '';

      try {
        const data = await apiRequest(path, { ...options, token: accessToken });
        return { ok: true, data };
      } catch (retryError) {
        if (
          retryError?.status === 401 &&
          !MFA_AUTH_ERROR_CODES.has(retryError?.errorCode)
        ) {
          unauthorizedErrorCode =
            typeof retryError?.errorCode === 'string'
              ? retryError.errorCode
              : '';
          clear();
          return unauthorized();
        }

        throw retryError;
      }
    }
  }

  return { request, user: initial.user };
}
