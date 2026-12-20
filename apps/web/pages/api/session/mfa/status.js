import { allowMethods, sendUnauthorized } from '../../../../lib/server-bff.js';
import { sendMfaError } from '../../../../lib/mfa-server.js';
import { createServerSession } from '../../../../lib/server-session.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET'])) return;

  const session = createServerSession(req, res);

  try {
    const result = await session.request('/v1/auth/mfa/status');

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    const mfa = result.data?.mfa;

    if (!mfa || typeof mfa !== 'object') {
      throw new Error('The API returned an unexpected MFA status response');
    }

    return res.status(200).json({
      ok: true,
      mfa: {
        enabled: mfa.enabled === true,
        recoveryCodesRemaining: Math.max(
          0,
          Number(mfa.recoveryCodesRemaining) || 0
        ),
        confirmedAt: mfa.confirmedAt || null,
      },
    });
  } catch (error) {
    return sendMfaError(
      res,
      error,
      'We could not load your MFA settings. Please try again.'
    );
  }
}
