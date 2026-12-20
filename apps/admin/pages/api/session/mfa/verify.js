import { apiRequest } from '@visit-zimbabwe/shared/api';
import { checkAuthRateLimit } from '../../../../lib/auth-rate-limit.js';
import { getClientIp, isSameOriginRequest } from '../../../../lib/request.js';
import {
  setAdminSessionCookies,
  toAdminUser,
} from '../../../../lib/admin-session.js';
import { normalizeMfaCode } from '../../../../lib/mfa.js';
import { sendAdminMfaError } from '../../../../lib/mfa-server.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  if (!isSameOriginRequest(req)) {
    return res
      .status(403)
      .json({ ok: false, message: 'Cross-origin request refused' });
  }

  const rate = await checkAuthRateLimit(
    `admin-mfa-verify:${getClientIp(req)}`
  );

  if (rate.limited) {
    res.setHeader(
      'Retry-After',
      String(Math.max(1, Math.ceil(rate.retryAfterMs / 1000)))
    );
    return res
      .status(429)
      .json({ ok: false, message: 'Too many attempts. Try again shortly.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : null;

  if (!body) {
    return res.status(400).json({ ok: false, message: 'Invalid request body' });
  }

  const mfaToken =
    typeof body.mfaToken === 'string' ? body.mfaToken.trim() : '';
  const code = normalizeMfaCode(body.code);

  if (!mfaToken || !code) {
    return res
      .status(400)
      .json({ ok: false, message: 'Enter your authentication code' });
  }

  try {
    const data = await apiRequest('/v1/auth/mfa/verify', {
      method: 'POST',
      body: { mfaToken, code },
    });

    const accessToken = data?.tokens?.access?.token;
    const refreshToken = data?.tokens?.refresh?.token;

    if (!accessToken || !refreshToken) {
      throw new Error('The API returned an unexpected MFA verification response');
    }

    const user = toAdminUser(data.user);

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
    return res.status(200).json({ ok: true, user });
  } catch (error) {
    return sendAdminMfaError(
      res,
      error,
      'Verification is temporarily unavailable. Please try again later.'
    );
  }
}
