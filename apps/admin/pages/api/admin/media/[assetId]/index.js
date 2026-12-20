import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  deleteAdminMediaAsset,
  getAdminMediaAsset,
  updateAdminMediaAsset,
} from '../../../../../lib/media-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'PATCH', 'DELETE'],
  });

  if (!context) return;

  const assetId = req.query.assetId;

  try {
    if (req.method === 'GET') {
      const asset = await getAdminMediaAsset(context.session, assetId);
      return res.status(200).json({ ok: true, asset });
    }

    if (req.method === 'PATCH') {
      const asset = await updateAdminMediaAsset(
        context.session,
        assetId,
        req.body
      );
      return res.status(200).json({ ok: true, asset });
    }

    const asset = await deleteAdminMediaAsset(context.session, assetId);
    return res.status(200).json({ ok: true, asset });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      req.method === 'GET'
        ? 'We could not load this media asset. Please try again.'
        : req.method === 'PATCH'
          ? 'We could not update this media asset. Please try again.'
          : 'We could not delete this media asset. Please try again.'
    );
  }
}
