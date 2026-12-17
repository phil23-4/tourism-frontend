import { apiRequest } from '@visit-zimbabwe/shared/api';
import { captureException } from '../../../../lib/monitoring.js';
import { normalizeText } from '../../../../lib/validation.js';
import {
  allowMethods,
  enforceAuthRateLimit,
  requireSameOrigin,
  sendRateLimited,
} from '../../../../lib/server-bff.js';

const INVALID_LINK =
  'This account restoration link is invalid or has expired. Request a new restoration email.';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;
  if (
    !(await enforceAuthRateLimit(req, res, 'restore-confirm'))
  ) {
    return;
  }

  const token = normalizeText(req.body?.token);

  if (!token) {
    return res.status(400).json({ ok: false, message: INVALID_LINK });
  }

  try {
    const data = await apiRequest('/v1/auth/restore-account/confirm', {
      method: 'POST',
      body: { token },
    });

    return res.status(200).json({
      ok: true,
      request: data?.request || null,
      message: 'Your restoration request has been sent for administrator approval.',
    });
  } catch (error) {
    if (error?.status === 400 || error?.status === 401) {
      return res.status(400).json({ ok: false, message: INVALID_LINK });
    }

    if (error?.status === 429) {
      return sendRateLimited(res, { retryAfterMs: 60 * 60 * 1000 });
    }

    captureException(error, { route: '/api/auth/restore-account/confirm' });
    return res.status(502).json({
      ok: false,
      message: 'We could not confirm account restoration right now. Please try again shortly.',
    });
  }
}
