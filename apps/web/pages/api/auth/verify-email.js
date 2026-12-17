import { apiRequest } from '@visit-zimbabwe/shared/api';
import { captureException } from '../../../lib/monitoring.js';
import { normalizeText } from '../../../lib/validation.js';
import {
  allowMethods,
  enforceAuthRateLimit,
  requireSameOrigin,
} from '../../../lib/server-bff.js';

const INVALID_LINK =
  'This verification link is invalid or has expired. Sign in and request a new one.';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;
  if (!(await enforceAuthRateLimit(req, res, 'verify-email'))) {
    return;
  }

  const token = normalizeText(req.body?.token);

  if (!token) {
    return res.status(400).json({ ok: false, message: INVALID_LINK });
  }

  try {
    await apiRequest('/v1/auth/verify-email', {
      method: 'POST',
      body: { token },
    });

    return res.status(200).json({ ok: true });
  } catch (error) {
    if (error?.status === 400 || error?.status === 401) {
      return res.status(400).json({ ok: false, message: INVALID_LINK });
    }

    captureException(error, { route: '/api/auth/verify-email' });
    return res.status(502).json({
      ok: false,
      message: 'We could not verify your email right now. Please try again shortly.',
    });
  }
}
