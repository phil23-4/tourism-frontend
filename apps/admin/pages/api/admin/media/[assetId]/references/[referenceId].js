import { requireAdminApi, sendAdminError } from '../../../../../../lib/admin-bff.js';
import { detachAdminMediaReference } from '../../../../../../lib/media-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['DELETE'] });

  if (!context) return;

  try {
    const asset = await detachAdminMediaReference(
      context.session,
      req.query.assetId,
      req.query.referenceId
    );
    return res.status(200).json({ ok: true, asset });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not detach that reference. Please try again.'
    );
  }
}
