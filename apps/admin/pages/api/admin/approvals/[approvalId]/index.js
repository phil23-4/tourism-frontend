import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { getAdminApproval } from '../../../../../lib/approvals-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const approval = await getAdminApproval(
      context.session,
      firstQuery(req.query?.approvalId)
    );
    return res.status(200).json({ ok: true, approval });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that approval request. Please try again.'
    );
  }
}
