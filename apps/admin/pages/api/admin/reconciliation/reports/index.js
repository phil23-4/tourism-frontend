import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { listAdminReconciliationReports } from '../../../../../lib/reconciliation-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const result = await listAdminReconciliationReports(
      context.session,
      req.query || {}
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load reconciliation reports. Please try again.'
    );
  }
}
