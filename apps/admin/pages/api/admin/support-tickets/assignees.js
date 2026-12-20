import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { listSupportAssigneeOptions } from '../../../../lib/support-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const result = await listSupportAssigneeOptions(
      context.session,
      context.admin
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load assignee options. Please try again.'
    );
  }
}
