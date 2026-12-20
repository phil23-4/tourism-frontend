import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { importAdminReconciliationReport } from '../../../../../lib/reconciliation-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const report = await importAdminReconciliationReport(
      context.session,
      body,
      req.headers?.['idempotency-key']
    );
    return res.status(201).json({ ok: true, report });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not import that settlement report. Please try again.'
    );
  }
}
