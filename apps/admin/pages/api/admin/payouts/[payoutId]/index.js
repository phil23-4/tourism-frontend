import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { getAdminPayout } from '../../../../../lib/finance-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  const payoutId = firstQuery(req.query.payoutId);

  try {
    const payout = await getAdminPayout(context.session, payoutId);
    return res.status(200).json({ ok: true, payout });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that payout. Please try again.'
    );
  }
}
