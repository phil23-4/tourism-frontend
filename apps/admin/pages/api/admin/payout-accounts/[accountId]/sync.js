import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { syncAdminPayoutAccount } from '../../../../../lib/finance-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const accountId = firstQuery(req.query.accountId);

  try {
    const account = await syncAdminPayoutAccount(
      context.session,
      accountId
    );
    return res.status(200).json({ ok: true, account });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not sync that payout account. Please try again.'
    );
  }
}
