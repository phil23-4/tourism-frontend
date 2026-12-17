import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { requestAdminUserPasswordReset } from '../../../../../lib/user-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const userId = firstQuery(req.query.userId);

  try {
    const result = await requestAdminUserPasswordReset(
      context.session,
      userId
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not send that password reset email. Please try again.'
    );
  }
}
