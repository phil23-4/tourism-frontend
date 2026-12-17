import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { getAdminPayment } from '../../../../../lib/finance-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  const paymentId = firstQuery(req.query.paymentId);

  try {
    const payment = await getAdminPayment(context.session, paymentId);
    return res.status(200).json({ ok: true, payment });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that payment. Please try again.'
    );
  }
}
