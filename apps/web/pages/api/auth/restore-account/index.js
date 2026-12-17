import { apiRequest } from '@visit-zimbabwe/shared/api';
import { captureException } from '../../../../lib/monitoring.js';
import { isValidEmail, normalizeText } from '../../../../lib/validation.js';
import {
  allowMethods,
  enforceAuthRateLimit,
  requireSameOrigin,
  sendRateLimited,
} from '../../../../lib/server-bff.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;
  if (
    !(await enforceAuthRateLimit(req, res, 'restore-account'))
  ) {
    return;
  }

  const email = normalizeText(req.body?.email).toLowerCase();

  if (!isValidEmail(email)) {
    return res.status(400).json({ ok: false, message: 'Enter a valid email address' });
  }

  try {
    await apiRequest('/v1/auth/restore-account', {
      method: 'POST',
      body: { email },
    });

    // Always the same answer: account restoration must not become an account
    // existence oracle.
    return res.status(200).json({
      ok: true,
      message:
        'If that address belongs to a deleted account, a restoration link is on its way.',
    });
  } catch (error) {
    if (error?.status === 429) {
      return sendRateLimited(res, { retryAfterMs: 60 * 60 * 1000 });
    }

    captureException(error, { route: '/api/auth/restore-account' });
    return res.status(502).json({
      ok: false,
      message: 'We could not start account restoration right now. Please try again shortly.',
    });
  }
}
