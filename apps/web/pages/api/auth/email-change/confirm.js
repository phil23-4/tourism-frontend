import { apiRequest } from '@visit-zimbabwe/shared/api';
import { captureException } from '../../../../lib/monitoring.js';
import { normalizeText } from '../../../../lib/validation.js';
import {
  allowMethods,
  enforceAuthRateLimit,
  requireSameOrigin,
} from '../../../../lib/server-bff.js';

const INVALID_LINK =
  'This email-change link is invalid or has expired. Request a new change from your profile settings.';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;
  if (!(await enforceAuthRateLimit(req, res, 'confirm-email-change'))) {
    return;
  }

  const token = normalizeText(req.body?.token);

  if (!token) {
    return res.status(400).json({ ok: false, message: INVALID_LINK });
  }

  try {
    const data = await apiRequest('/v1/auth/email-change/confirm', {
      method: 'POST',
      body: { token },
    });

    return res.status(200).json({
      ok: true,
      sessionsRevoked:
        typeof data?.sessionsRevoked === 'number'
          ? data.sessionsRevoked
          : null,
    });
  } catch (error) {
    if (error?.errorCode === 'EMAIL_TAKEN') {
      return res.status(409).json({
        ok: false,
        message:
          'That email address became unavailable before this link was used. Request a new email change.',
      });
    }

    if (error?.status === 400 || error?.status === 401) {
      return res.status(400).json({ ok: false, message: INVALID_LINK });
    }

    captureException(error, { route: '/api/auth/email-change/confirm' });
    return res.status(502).json({
      ok: false,
      message:
        'We could not confirm your email change right now. Please try again shortly.',
    });
  }
}
