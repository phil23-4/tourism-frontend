import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { listAdminRoles } from '../../../../lib/user-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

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
