import { checkAuthRateLimit } from '../../../../lib/auth-rate-limit.js';
import { getClientIp } from '../../../../lib/request.js';
import { requireAdminMfaSession } from '../../../../lib/admin-bff.js';
import { sendAdminMfaError } from '../../../../lib/mfa-server.js';

export default async function handler(req, res) {
  const context = await requireAdminMfaSession(req, res, {
    methods: ['POST'],
  });

  if (!context) return;

  const rate = await checkAuthRateLimit(`admin-mfa-setup:${getClientIp(req)}`);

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
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!password) {
    return res
      .status(400)
      .json({ ok: false, message: 'Enter your current password' });
  }

  try {
    const result = await context.session.request('/v1/auth/mfa/setup', {
      method: 'POST',
      body: { password },
    });

    if (!result.ok) {
      return res.status(401).json({ ok: false, message: 'Please sign in again.' });
    }

    const data = result.data || {};

    if (typeof data.secret !== 'string' || !data.secret) {
      throw new Error('The API returned an unexpected MFA setup response');
    }

    return res.status(200).json({
      ok: true,
      secret: data.secret,
      otpauthUrl: data.otpauthUrl || '',
      expiresAt: data.expiresAt || null,
    });
  } catch (error) {
    return sendAdminMfaError(
      res,
      error,
      'MFA setup is temporarily unavailable. Please try again later.'
    );
  }
}
