import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { decideAdminApproval } from '../../../../../lib/approvals-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const approval = await decideAdminApproval(
      context.session,
      firstQuery(req.query?.approvalId),
      'approve',
      { reason: typeof body.reason === 'string' ? body.reason : '' }
    );
    return res.status(200).json({ ok: true, approval });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not approve that request. Please try again.'
    );
  }
}
