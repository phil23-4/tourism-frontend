import { requireAdminMfaSession } from '../../../../lib/admin-bff.js';
import { sendAdminMfaError } from '../../../../lib/mfa-server.js';

export default async function handler(req, res) {
  const context = await requireAdminMfaSession(req, res, {
    methods: ['GET'],
  });

  if (!context) return;

  try {
    const result = await context.session.request('/v1/auth/mfa/status');

    if (!result.ok) {
      return res.status(401).json({ ok: false, message: 'Please sign in again.' });
    }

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
    return sendAdminMfaError(
      res,
      error,
      'We could not load your MFA settings. Please try again.'
    );
  }
}
