import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  ATTRACTION_FORM_SPEC,
  deleteAdminAttraction,
  getAdminAttraction,
  readContentMultipart,
  updateAdminAttraction,
} from '../../../../../lib/content-server.js';

export const config = { api: { bodyParser: false } };

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'PATCH', 'DELETE'],
  });

  if (!context) return;

  const attractionId = firstQuery(req.query.attractionId);

  if (req.method === 'GET') {
    try {
      const attraction = await getAdminAttraction(
        context.session,
        attractionId
      );
      return res.status(200).json({ ok: true, attraction });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load that attraction. Please try again.'
      );
    }
  }

  if (req.method === 'PATCH') {
    try {
      const formData = await readContentMultipart(
        req,
        ATTRACTION_FORM_SPEC
      );
      const attraction = await updateAdminAttraction(
        context.session,
        attractionId,
        formData
      );
      return res.status(200).json({ ok: true, attraction });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not save that attraction. Please try again.'
      );
    }
  }

  try {
    const result = await deleteAdminAttraction(
      context.session,
      attractionId,
      firstQuery(req.query.reason)
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not delete that attraction. Please try again.'
    );
  }
}
