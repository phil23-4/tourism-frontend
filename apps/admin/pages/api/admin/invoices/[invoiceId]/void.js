import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { voidAdminInvoice } from '../../../../../lib/invoices-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const invoice = await voidAdminInvoice(
      context.session,
      req.query?.invoiceId,
      body
    );
    return res.status(200).json({ ok: true, invoice });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not void that invoice. Please try again.'
    );
  }
}
