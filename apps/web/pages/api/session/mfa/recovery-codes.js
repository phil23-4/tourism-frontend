import { checkAuthRateLimit } from '../../../../lib/auth-rate-limit.js';
import { getClientIp, isSameOriginRequest } from '../../../../lib/request.js';
import { createServerSession } from '../../../../lib/server-session.js';
import { readSession } from '../../../../lib/session.js';
import { normalizeMfaCode } from '../../../../lib/mfa.js';
import { sendMfaError } from '../../../../lib/mfa-server.js';
import { sendUnauthorized } from '../../../../lib/server-bff.js';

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

  const rate = await checkAuthRateLimit(`mfa-recovery:${getClientIp(req)}`);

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

  const session = createServerSession(req, res);

  try {
    const result = await session.request('/v1/auth/mfa/recovery-codes', {
      method: 'POST',
      body: { password, code },
    });

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    return res.status(200).json({
      ok: true,
      recoveryCodes: Array.isArray(result.data?.recoveryCodes)
        ? result.data.recoveryCodes
        : [],
    });
  } catch (error) {
    return sendMfaError(
      res,
      error,
      'Recovery codes could not be regenerated. Please try again.'
    );
  }
}
