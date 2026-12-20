import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { listAdminReports } from '../../../../lib/reports-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const reports = await listAdminReports(context.session);
    return res.status(200).json({ ok: true, reports });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load the report catalogue. Please try again.'
    );
  }
}
