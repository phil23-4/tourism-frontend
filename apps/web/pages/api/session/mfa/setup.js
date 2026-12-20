import { checkAuthRateLimit } from '../../../../lib/auth-rate-limit.js';
import { getClientIp, isSameOriginRequest } from '../../../../lib/request.js';
import { sendUnauthorized } from '../../../../lib/server-bff.js';
import { createServerSession } from '../../../../lib/server-session.js';
import { readSession } from '../../../../lib/session.js';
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

  const rate = await checkAuthRateLimit(`mfa-setup:${getClientIp(req)}`);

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

  const session = createServerSession(req, res);

  try {
    const result = await session.request('/v1/auth/mfa/setup', {
      method: 'POST',
      body: { password },
    });

    if (!result.ok) {
      return sendUnauthorized(res, result.errorCode);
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
    return sendMfaError(
      res,
      error,
      'MFA setup is temporarily unavailable. Please try again later.'
    );
  }
}
