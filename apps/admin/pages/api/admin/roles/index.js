import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  createAdminRole,
  listAdminRoles,
} from '../../../../lib/user-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const roles = await listAdminRoles(context.session);
      return res.status(200).json({ ok: true, roles });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load roles. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const role = await createAdminRole(context.session, body);
    return res.status(201).json({ ok: true, role });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not create that role. Please try again.'
    );
  }
}
