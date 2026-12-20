import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { listAdminPermissionCatalogue } from '../../../../lib/user-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const catalogue = await listAdminPermissionCatalogue(context.session);
    return res.status(200).json({ ok: true, ...catalogue });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load the permission catalogue. Please try again.'
    );
  }
}
