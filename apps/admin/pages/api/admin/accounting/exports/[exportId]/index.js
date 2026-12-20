import { requireAdminApi, sendAdminError } from '../../../../../../lib/admin-bff.js';
import { getAdminAccountingExport } from '../../../../../../lib/accounting-exports-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const exportJob = await getAdminAccountingExport(
      context.session,
      req.query?.exportId
    );
    return res.status(200).json({ ok: true, exportJob });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that accounting export. Please try again.'
    );
  }
}
