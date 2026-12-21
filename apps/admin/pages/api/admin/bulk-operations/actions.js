import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { listAdminBulkActions } from '../../../../lib/bulk-operations-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const result = await listAdminBulkActions(context.session);
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load the bulk action catalogue. Please try again.'
    );
  }
}
