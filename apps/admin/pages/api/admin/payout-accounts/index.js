import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { listAdminPayoutAccounts } from '../../../../lib/finance-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const result = await listAdminPayoutAccounts(context.session, req.query);
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load payout accounts. Please try again.'
    );
  }
}
