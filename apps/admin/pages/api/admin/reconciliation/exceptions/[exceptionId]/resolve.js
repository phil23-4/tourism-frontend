import { requireAdminApi, sendAdminError } from '../../../../../../lib/admin-bff.js';
import { resolveAdminReconciliationException } from '../../../../../../lib/reconciliation-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const exception = await resolveAdminReconciliationException(
      context.session,
      req.query?.exceptionId,
      body,
      req.headers?.['idempotency-key']
    );
    return res.status(200).json({ ok: true, exception });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not resolve that reconciliation exception. Please try again.'
    );
  }
}
