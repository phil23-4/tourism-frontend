import { requireAdminApi, sendAdminError } from '../../../../../../lib/admin-bff.js';
import {
  listAdminUserSessions,
  revokeAdminUserSessions,
} from '../../../../../../lib/user-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'DELETE'],
  });

  if (!context) return;

  const userId = firstQuery(req.query.userId);

  if (req.method === 'GET') {
    try {
      const sessions = await listAdminUserSessions(context.session, userId);
      return res.status(200).json({ ok: true, sessions });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load that person’s sessions. Please try again.'
      );
    }
  }

  try {
    const result = await revokeAdminUserSessions(context.session, userId);
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not revoke those sessions. Please try again.'
    );
  }
}
