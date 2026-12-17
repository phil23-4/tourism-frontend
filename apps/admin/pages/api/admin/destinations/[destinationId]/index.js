import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  DESTINATION_FORM_SPEC,
  deleteAdminDestination,
  getAdminDestination,
  readContentMultipart,
  updateAdminDestination,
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

  const destinationId = firstQuery(req.query.destinationId);

  if (req.method === 'GET') {
    try {
      const destination = await getAdminDestination(
        context.session,
        destinationId
      );
      return res.status(200).json({ ok: true, destination });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load that destination. Please try again.'
      );
    }
  }

  if (req.method === 'PATCH') {
    try {
      const formData = await readContentMultipart(
        req,
        DESTINATION_FORM_SPEC
      );
      const destination = await updateAdminDestination(
        context.session,
        destinationId,
        formData
      );
      return res.status(200).json({ ok: true, destination });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not save that destination. Please try again.'
      );
    }
  }

  try {
    const result = await deleteAdminDestination(
      context.session,
      destinationId,
      firstQuery(req.query.reason)
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not delete that destination. Please try again.'
    );
  }
}
