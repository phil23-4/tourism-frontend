import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { getAdminPayoutAccount } from '../../../../../lib/finance-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  const accountId = firstQuery(req.query.accountId);

  try {
    const account = await getAdminPayoutAccount(
      context.session,
      accountId
    );
    return res.status(200).json({ ok: true, account });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that payout account. Please try again.'
    );
  }
}
