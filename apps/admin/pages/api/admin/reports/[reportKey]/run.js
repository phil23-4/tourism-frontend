import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { runAdminReport } from '../../../../../lib/reports-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  const reportKey = firstQuery(req.query.reportKey);

  try {
    const report = await runAdminReport(
      context.session,
      reportKey,
      req.query
    );
    return res.status(200).json({ ok: true, report });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not run that report. Please try again.'
    );
  }
}
