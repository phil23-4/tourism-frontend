import { apiRequest } from '@visit-zimbabwe/shared/api';
import { checkAuthRateLimit } from '../../../lib/auth-rate-limit.js';
import { getClientIp, isSameOriginRequest } from '../../../lib/request.js';
import {
  setAdminSessionCookies,
  toAdminUser,
} from '../../../lib/admin-session.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  if (!isSameOriginRequest(req)) {
    return res.status(403).json({ ok: false, message: 'Cross-origin request refused' });
  }

  const rate = await checkAuthRateLimit(`admin-login:${getClientIp(req)}`);

  if (rate.limited) {
    res.setHeader(
      'Retry-After',
      String(Math.max(1, Math.ceil(rate.retryAfterMs / 1000)))
    );
    return res.status(429).json({ ok: false, message: 'Too many attempts. Try again shortly.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : null;

  if (!body) {
    return res.status(400).json({ ok: false, message: 'Invalid request body' });
  }

  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) {
    return res.status(400).json({ ok: false, message: 'Email and password are required' });
  }

  try {
    const data = await apiRequest('/v1/auth/login', {
      method: 'POST',
      body: { email, password },
    });

    if (data?.mfaRequired) {
      if (typeof data.mfaToken !== 'string' || !data.mfaToken) {
        throw new Error('The API returned an unexpected MFA challenge');
      }

      // No session cookies are issued until the second factor is verified.
      return res.status(202).json({
        ok: true,
        mfaRequired: true,
        mfaToken: data.mfaToken,
        expiresAt: data.expiresAt || null,
      });
    }

    const accessToken = data?.tokens?.access?.token;
    const refreshToken = data?.tokens?.refresh?.token;

    if (!accessToken || !refreshToken) {
      throw new Error('The API returned an unexpected login response');
    }

    const mfaEnrollmentRequired = data?.mfaEnrollmentRequired === true;
    const user = toAdminUser(
      mfaEnrollmentRequired
        ? { ...data.user, mfaEnrollmentRequired: true }
        : data.user
    );

    if (!user) {
      // Do not leave a live refresh token behind for an account that cannot
      // use the admin, and do not create a session.
      try {
        await apiRequest('/v1/auth/logout', {
          method: 'POST',
          body: { refreshToken },
        });
      } catch (error) {
        // Best effort only; the token was still never written to a cookie.
      }

      return res.status(403).json({
        ok: false,
        message: 'This account does not have administrator access.',
        errorCode: 'NOT_ADMIN',
      });
    }

    setAdminSessionCookies(res, { accessToken, refreshToken, user });
    return res.status(200).json({
      ok: true,
      user,
      ...(mfaEnrollmentRequired ? { mfaEnrollmentRequired: true } : {}),
    });
  } catch (error) {
    if (error?.errorCode === 'ADMIN_IP_DENIED') {
      return res.status(403).json({
        ok: false,
        message: 'Admin access is not allowed from this IP address.',
        errorCode: 'ADMIN_IP_DENIED',
      });
    }

    if (error?.status === 401) {
      return res.status(401).json({
        ok: false,
        message: 'Incorrect email or password',
        errorCode: 'AUTHENTICATION_FAILED',
      });
    }

    if (error?.status === 429) {
      return res.status(429).json({
        ok: false,
        message: 'Too many attempts. Try again shortly.',
      });
    }

    // eslint-disable-next-line no-console
    console.error('Admin sign-in failed', error);
    return res.status(502).json({
      ok: false,
      message: 'Sign-in is temporarily unavailable. Please try again later.',
    });
  }
}
