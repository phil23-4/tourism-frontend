import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { startAdminPayoutOnboarding } from '../../../../lib/finance-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const result = await startAdminPayoutOnboarding(context.session, {
      user: typeof body.user === 'string' ? body.user : '',
    });
    return res.status(201).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not start payout onboarding. Please try again.'
    );
  }
}
