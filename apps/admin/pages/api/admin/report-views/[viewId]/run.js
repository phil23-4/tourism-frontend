import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { runAdminReportView } from '../../../../../lib/reports-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  const viewId = firstQuery(req.query.viewId);

  try {
    const result = await runAdminReportView(context.session, viewId);
    return res
      .status(200)
      .json({ ok: true, report: result.report, view: result.view });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not run that saved report view. Please try again.'
    );
  }
}
