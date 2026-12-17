import { apiRequest } from '@visit-zimbabwe/shared/api';
import { captureException } from '../../../lib/monitoring.js';
import { isValidEmail, normalizeText } from '../../../lib/validation.js';
import {
  allowMethods,
  enforceAuthRateLimit,
  requireSameOrigin,
  sendRateLimited,
} from '../../../lib/server-bff.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;
  if (!(await enforceAuthRateLimit(req, res, 'forgot'))) {
    return;
  }

  const email = normalizeText(req.body?.email).toLowerCase();

  if (!isValidEmail(email)) {
    return res.status(400).json({ ok: false, message: 'Enter a valid email address' });
  }

  try {
    await apiRequest('/v1/auth/forgot-password', {
      method: 'POST',
      body: { email },
    });

    // The API always answers 204, whether or not the account exists.
    return res.status(200).json({
      ok: true,
      message: 'If an account exists for that address, a reset link is on its way.',
    });
  } catch (error) {
    if (error?.status === 429) {
      return sendRateLimited(res, { retryAfterMs: 60_000 });
    }

    captureException(error, { route: '/api/auth/forgot-password' });
    return res.status(502).json({
      ok: false,
      message: 'We could not send the reset email right now. Please try again shortly.',
    });
  }
}
