import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { listAdminAccountingExporters } from '../../../../lib/accounting-exports-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const result = await listAdminAccountingExporters(context.session);
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load the accounting exporter catalogue. Please try again.'
    );
  }
}
