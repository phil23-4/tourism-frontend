import { createServerSession } from '../../../lib/server-session.js';
import { sendAccountError } from '../../../lib/server-account.js';
import {
  allowMethods,
  enforceAuthRateLimit,
  requireSameOrigin,
  sendRateLimited,
  sendUnauthorized,
} from '../../../lib/server-bff.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;
  if (!(await enforceAuthRateLimit(req, res, 'send-verification'))) return;

  const session = createServerSession(req, res);

  try {
    const result = await session.request('/v1/auth/send-verification-email', {
      method: 'POST',
    });

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    return res.status(200).json({
      ok: true,
      message: 'If your email is not verified yet, a new verification email is on its way.',
    });
  } catch (error) {
    if (error?.status === 429) {
      return sendRateLimited(res, { retryAfterMs: 60_000 });
    }

    return sendAccountError(
      res,
      error,
      'We could not send a verification email right now. Please try again.'
    );
  }
}
