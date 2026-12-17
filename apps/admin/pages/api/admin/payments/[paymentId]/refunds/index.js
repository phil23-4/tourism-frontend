import { requireAdminApi, sendAdminError } from '../../../../../../lib/admin-bff.js';
import {
  createAdminPaymentRefund,
  listAdminPaymentRefunds,
} from '../../../../../../lib/finance-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  const paymentId = firstQuery(req.query.paymentId);

  if (req.method === 'GET') {
    try {
      const result = await listAdminPaymentRefunds(
        context.session,
        paymentId,
        req.query
      );
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load refunds. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const refund = await createAdminPaymentRefund(
      context.session,
      paymentId,
      {
        amountMinor:
          body.amountMinor === undefined ? undefined : body.amountMinor,
        reason: typeof body.reason === 'string' ? body.reason : '',
        overridePolicy: body.overridePolicy === true,
      }
    );
    return res.status(201).json({ ok: true, refund });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not create that refund. Please try again.'
    );
  }
}
