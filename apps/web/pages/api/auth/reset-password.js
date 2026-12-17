import { apiRequest } from '@visit-zimbabwe/shared/api';
import { captureException } from '../../../lib/monitoring.js';
import { validateNewPassword } from '../../../lib/password.js';
import { normalizeText } from '../../../lib/validation.js';
import {
  allowMethods,
  enforceAuthRateLimit,
  requireSameOrigin,
  sendRateLimited,
} from '../../../lib/server-bff.js';

const INVALID_LINK =
  'This reset link is invalid or has expired. Request a new password reset email.';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;
  if (!(await enforceAuthRateLimit(req, res, 'reset'))) {
    return;
  }

  const token = normalizeText(req.body?.token);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!token) {
    return res.status(400).json({ ok: false, message: INVALID_LINK });
  }

  const passwordCheck = validateNewPassword(password);

  if (!passwordCheck.valid) {
    return res.status(400).json({ ok: false, message: passwordCheck.message });
  }

  try {
    await apiRequest('/v1/auth/reset-password', {
      method: 'POST',
      body: { token, password },
    });

    return res.status(200).json({ ok: true });
  } catch (error) {
    if (error?.status === 400 || error?.status === 401 || error?.status === 404) {
      return res.status(400).json({ ok: false, message: INVALID_LINK });
    }

    if (error?.status === 429) {
      return sendRateLimited(res, { retryAfterMs: 60_000 });
    }

    captureException(error, { route: '/api/auth/reset-password' });
    return res.status(502).json({
      ok: false,
      message: 'We could not reset your password right now. Please try again shortly.',
    });
  }
}
