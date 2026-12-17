import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { runAdminPayoutAction } from '../../../../../lib/finance-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const payoutId = firstQuery(req.query.payoutId);
  const action = firstQuery(req.query.action);
  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const payout = await runAdminPayoutAction(
      context.session,
      payoutId,
      action,
      {
        reference: typeof body.reference === 'string' ? body.reference : '',
        reason: typeof body.reason === 'string' ? body.reason : '',
      }
    );
    return res.status(200).json({ ok: true, payout });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not update that payout. Please try again.'
    );
  }
}
