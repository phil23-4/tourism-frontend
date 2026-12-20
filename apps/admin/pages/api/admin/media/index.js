import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  listAdminMediaAssets,
  readMediaUploadMultipart,
  uploadAdminMediaAsset,
} from '../../../../lib/media-server.js';

// The upload arrives as multipart/form-data, so Next's JSON body parser must
// stay off and the raw request is read by readMediaUploadMultipart.
export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminMediaAssets(context.session, req.query);
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load the media library. Please try again.'
      );
    }
  }

  try {
    const formData = await readMediaUploadMultipart(req);
    const asset = await uploadAdminMediaAsset(context.session, formData);
    return res.status(201).json({ ok: true, asset });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not upload that image. Please try again.'
    );
  }
}
