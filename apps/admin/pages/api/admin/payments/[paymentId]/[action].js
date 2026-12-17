import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { runAdminPaymentAction } from '../../../../../lib/finance-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const paymentId = firstQuery(req.query.paymentId);
  const action = firstQuery(req.query.action);

  try {
    const payment = await runAdminPaymentAction(
      context.session,
      paymentId,
      action
    );
    return res.status(200).json({ ok: true, payment });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not update that payment. Please try again.'
    );
  }
}
