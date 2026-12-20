import { requireAdminApi, sendAdminError } from '../../../../../../lib/admin-bff.js';
import { getAdminReconciliationException } from '../../../../../../lib/reconciliation-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const exception = await getAdminReconciliationException(
      context.session,
      req.query?.exceptionId
    );
    return res.status(200).json({ ok: true, exception });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that reconciliation exception. Please try again.'
    );
  }
}
