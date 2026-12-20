import { checkAuthRateLimit } from '../../../../lib/auth-rate-limit.js';
import { getClientIp } from '../../../../lib/request.js';
import { requireAdminMfaSession } from '../../../../lib/admin-bff.js';
import {
  appendAdminSessionCookies,
  toAdminUser,
} from '../../../../lib/admin-session.js';
import { normalizeMfaCode } from '../../../../lib/mfa.js';
import { sendAdminMfaError } from '../../../../lib/mfa-server.js';

export default async function handler(req, res) {
  const context = await requireAdminMfaSession(req, res, {
    methods: ['POST'],
  });

  if (!context) return;

  const rate = await checkAuthRateLimit(
    `admin-mfa-confirm:${getClientIp(req)}`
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
  const code = normalizeMfaCode(body?.code);

  if (!code) {
    return res
      .status(400)
      .json({ ok: false, message: 'Enter the authentication code' });
  }

  try {
    const result = await context.session.request('/v1/auth/mfa/confirm', {
      method: 'POST',
      body: { code },
    });

    if (!result.ok) {
      return res.status(401).json({ ok: false, message: 'Please sign in again.' });
    }

    const recoveryCodes = Array.isArray(result.data?.recoveryCodes)
      ? result.data.recoveryCodes
      : [];

    // Enrollment is complete. Clear the navigation hint on the readable user
    // cookie so the shell stops redirecting to setup. Use the authoritative
    // /users/me response when it is available; the confirm response itself
    // proves the token belongs to the signed-in account.
    let admin = null;

    try {
      const me = await context.session.request('/v1/users/me');
      if (me.ok) admin = toAdminUser(me.data?.user);
    } catch (error) {
      // The API has already enabled MFA. Fall back to the locally verified
      // admin identity so the operator does not lose the recovery codes.
      admin = toAdminUser(context.admin);
    }

    if (!admin) admin = toAdminUser(context.admin);

    let responseUser = admin;
    if (admin) {
      const cleanAdmin = { ...admin };
      delete cleanAdmin.mfaEnrollmentRequired;
      responseUser = cleanAdmin;
      appendAdminSessionCookies(res, { user: cleanAdmin });
    }

    return res.status(200).json({
      ok: true,
      enabled: true,
      recoveryCodes,
      revokedSessions: Number(result.data?.revokedSessions) || 0,
      ...(responseUser ? { user: responseUser } : {}),
    });
  } catch (error) {
    return sendAdminMfaError(
      res,
      error,
      'MFA confirmation is temporarily unavailable. Please try again later.'
    );
  }
}
