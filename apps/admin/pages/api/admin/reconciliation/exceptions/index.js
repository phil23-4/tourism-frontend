import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { listAdminReconciliationExceptions } from '../../../../../lib/reconciliation-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const result = await listAdminReconciliationExceptions(
      context.session,
      req.query || {}
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load reconciliation exceptions. Please try again.'
    );
  }
}
