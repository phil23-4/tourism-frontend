import { checkAuthRateLimit } from '../../../../lib/auth-rate-limit.js';
import { getClientIp, isSameOriginRequest } from '../../../../lib/request.js';
import { sendUnauthorized } from '../../../../lib/server-bff.js';
import { createServerSession } from '../../../../lib/server-session.js';
import {
  appendSessionCookies,
  readSession,
  toPublicUser,
} from '../../../../lib/session.js';
import { normalizeMfaCode } from '../../../../lib/mfa.js';
import { sendMfaError } from '../../../../lib/mfa-server.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  if (!isSameOriginRequest(req)) {
    return res
      .status(403)
      .json({ ok: false, message: 'Cross-origin request refused' });
  }

  const initial = readSession(req);

  if (!initial.user || (!initial.accessToken && !initial.refreshToken)) {
    return res.status(401).json({ ok: false, message: 'Please sign in again.' });
  }

  const rate = await checkAuthRateLimit(`mfa-confirm:${getClientIp(req)}`);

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
  const code = normalizeMfaCode(body?.code);

  if (!code) {
    return res
      .status(400)
      .json({ ok: false, message: 'Enter the authentication code' });
  }

  const session = createServerSession(req, res);

  try {
    const result = await session.request('/v1/auth/mfa/confirm', {
      method: 'POST',
      body: { code },
    });

    if (!result.ok) {
      return sendUnauthorized(res, result.errorCode);
    }

    const recoveryCodes = Array.isArray(result.data?.recoveryCodes)
      ? result.data.recoveryCodes
      : [];

    // Enrollment is complete. Drop the navigation hint from the readable user
    // cookie while preserving any token cookies refreshed during this request.
    let user = null;

    try {
      const me = await session.request('/v1/users/me');
      if (me.ok) user = toPublicUser(me.data?.user);
    } catch (error) {
      user = null;
    }

    if (!user) {
      const clean = { ...initial.user };
      delete clean.mfaEnrollmentRequired;
      user = toPublicUser(clean);
    }

    if (user) appendSessionCookies(res, { user });

    return res.status(200).json({
      ok: true,
      enabled: true,
      recoveryCodes,
      revokedSessions: Number(result.data?.revokedSessions) || 0,
      ...(user ? { user } : {}),
    });
  } catch (error) {
    return sendMfaError(
      res,
      error,
      'MFA confirmation is temporarily unavailable. Please try again later.'
    );
  }
}
