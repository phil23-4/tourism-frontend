import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { getAdminAccountingIntegrity } from '../../../../lib/accounting-exports-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const result = await getAdminAccountingIntegrity(
      context.session,
      req.query || {}
    );
    return res.status(200).json({ ok: true, report: result.report });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not run the financial-integrity report. Please try again.'
    );
  }
}
