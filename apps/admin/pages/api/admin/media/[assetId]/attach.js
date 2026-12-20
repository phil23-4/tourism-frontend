import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { attachAdminMediaAsset } from '../../../../../lib/media-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  try {
    const result = await attachAdminMediaAsset(
      context.session,
      req.query.assetId,
      req.body
    );
    return res.status(200).json({
      ok: true,
      asset: result.asset,
      reference: result.reference,
    });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not attach this asset. Please try again.'
    );
  }
}
