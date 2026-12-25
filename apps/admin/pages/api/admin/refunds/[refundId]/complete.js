import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { completeAdminRefund } from '../../../../../lib/finance-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const refundId = firstQuery(req.query.refundId);
  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const refund = await completeAdminRefund(context.session, refundId, body);
    return res.status(200).json({ ok: true, refund });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not complete that refund. Please try again.'
    );
  }
}
