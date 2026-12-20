import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  listAdminReconciliationRuns,
  runAdminReconciliation,
} from '../../../../../lib/reconciliation-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminReconciliationRuns(
        context.session,
        req.query || {}
      );
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load reconciliation runs. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const run = await runAdminReconciliation(
      context.session,
      body,
      req.headers?.['idempotency-key']
    );
    return res.status(201).json({ ok: true, run });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not start that reconciliation run. Please try again.'
    );
  }
}
