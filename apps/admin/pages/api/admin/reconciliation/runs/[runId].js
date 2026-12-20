import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { getAdminReconciliationRun } from '../../../../../lib/reconciliation-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const run = await getAdminReconciliationRun(
      context.session,
      req.query?.runId
    );
    return res.status(200).json({ ok: true, run });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that reconciliation run. Please try again.'
    );
  }
}
