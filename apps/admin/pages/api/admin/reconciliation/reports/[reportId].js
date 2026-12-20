import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { getAdminReconciliationReport } from '../../../../../lib/reconciliation-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const report = await getAdminReconciliationReport(
      context.session,
      req.query?.reportId
    );
    return res.status(200).json({ ok: true, report });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that settlement report. Please try again.'
    );
  }
}
