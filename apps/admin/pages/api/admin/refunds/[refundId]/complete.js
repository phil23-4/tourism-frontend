import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { completeAdminRefund } from '../../../../../lib/finance-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const refundId = firstQuery(req.query.refundId);

  try {
    const refund = await completeAdminRefund(context.session, refundId);
    return res.status(200).json({ ok: true, refund });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not complete that refund. Please try again.'
    );
  }
}
