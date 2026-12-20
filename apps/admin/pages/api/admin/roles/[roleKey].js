import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  deleteAdminRole,
  getAdminRole,
  updateAdminRole,
} from '../../../../lib/user-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'PATCH', 'DELETE'],
  });

  if (!context) return;

  const roleKey = firstQuery(req.query.roleKey);

  if (req.method === 'GET') {
    try {
      const role = await getAdminRole(context.session, roleKey);
      return res.status(200).json({ ok: true, role });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load that role. Please try again.'
      );
    }
  }

  if (req.method === 'DELETE') {
    try {
      const result = await deleteAdminRole(context.session, roleKey);
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not delete that role. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const role = await updateAdminRole(context.session, roleKey, body);
    return res.status(200).json({ ok: true, role });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not update that role. Please try again.'
    );
  }
}
