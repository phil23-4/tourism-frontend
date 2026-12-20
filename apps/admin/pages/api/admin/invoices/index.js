import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  issueAdminInvoice,
  listAdminInvoices,
} from '../../../../lib/invoices-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminInvoices(context.session, req.query || {});
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load invoices. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const invoice = await issueAdminInvoice(context.session, body);
    return res.status(201).json({ ok: true, invoice });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not issue that invoice. Please try again.'
    );
  }
}
