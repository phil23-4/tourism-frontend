import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  TOUR_FORM_SPEC,
  deleteAdminTour,
  getAdminTour,
  readContentMultipart,
  updateAdminTour,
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

  const tourId = firstQuery(req.query.tourId);

  if (req.method === 'GET') {
    try {
      const tour = await getAdminTour(context.session, tourId);
      return res.status(200).json({ ok: true, tour });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load that tour. Please try again.'
      );
    }
  }

  if (req.method === 'PATCH') {
    try {
      const formData = await readContentMultipart(req, TOUR_FORM_SPEC);
      const tour = await updateAdminTour(context.session, tourId, formData);
      return res.status(200).json({ ok: true, tour });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not save that tour. Please try again.'
      );
    }
  }

  try {
    const result = await deleteAdminTour(
      context.session,
      tourId,
      firstQuery(req.query.reason)
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not delete that tour. Please try again.'
    );
  }
}
