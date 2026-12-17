import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { updateAdminUserRole } from '../../../../../lib/user-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['PATCH'] });

  if (!context) return;

  const userId = firstQuery(req.query.userId);
  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const user = await updateAdminUserRole(context.session, userId, {
      role: typeof body.role === 'string' ? body.role : '',
    });
    return res.status(200).json({ ok: true, user });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not change that role. Please try again.'
    );
  }
}
