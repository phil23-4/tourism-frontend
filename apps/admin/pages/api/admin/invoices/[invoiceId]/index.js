import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { getAdminInvoice } from '../../../../../lib/invoices-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const result = await getAdminInvoice(
      context.session,
      req.query?.invoiceId
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that invoice. Please try again.'
    );
  }
}
