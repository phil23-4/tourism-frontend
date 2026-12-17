import { requireAdminApi, sendAdminError } from '../../../../../../lib/admin-bff.js';
import { revokeAdminUserSession } from '../../../../../../lib/user-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['DELETE'] });

  if (!context) return;

  const userId = firstQuery(req.query.userId);
  const sessionId = firstQuery(req.query.sessionId);

  try {
    const result = await revokeAdminUserSession(
      context.session,
      userId,
      sessionId
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not revoke that session. Please try again.'
    );
  }
}
