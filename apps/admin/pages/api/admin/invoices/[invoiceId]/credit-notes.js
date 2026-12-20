import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { issueAdminCreditNote } from '../../../../../lib/invoices-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const result = await issueAdminCreditNote(
      context.session,
      req.query?.invoiceId,
      body
    );
    return res.status(201).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not issue that credit note. Please try again.'
    );
  }
}
