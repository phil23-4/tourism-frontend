import { checkAuthRateLimit } from '../../../../lib/auth-rate-limit.js';
import { getClientIp } from '../../../../lib/request.js';
import { requireAdminMfaSession } from '../../../../lib/admin-bff.js';
import { normalizeMfaCode } from '../../../../lib/mfa.js';
import { sendAdminMfaError } from '../../../../lib/mfa-server.js';

export default async function handler(req, res) {
  const context = await requireAdminMfaSession(req, res, {
    methods: ['POST'],
  });

  if (!context) return;

  const rate = await checkAuthRateLimit(
    `admin-mfa-recovery:${getClientIp(req)}`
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
  const password = typeof body?.password === 'string' ? body.password : '';
  const code = normalizeMfaCode(body?.code);

  if (!password || !code) {
    return res.status(400).json({
      ok: false,
      message: 'Enter your password and an authentication code',
    });
  }

  try {
    const result = await context.session.request(
      '/v1/auth/mfa/recovery-codes',
      {
        method: 'POST',
        body: { password, code },
      }
    );

    if (!result.ok) {
      return res.status(401).json({ ok: false, message: 'Please sign in again.' });
    }

    return res.status(200).json({
      ok: true,
      recoveryCodes: Array.isArray(result.data?.recoveryCodes)
        ? result.data.recoveryCodes
        : [],
    });
  } catch (error) {
    return sendAdminMfaError(
      res,
      error,
      'Recovery codes could not be regenerated. Please try again.'
    );
  }
}
