import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  TOUR_FORM_SPEC,
  createAdminTour,
  listAdminTours,
  readContentMultipart,
} from '../../../../lib/content-server.js';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminTours(context.session, req.query);
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load tours. Please try again.'
      );
    }
  }

  try {
    const formData = await readContentMultipart(req, TOUR_FORM_SPEC);
    const tour = await createAdminTour(context.session, formData);
    return res.status(201).json({ ok: true, tour });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not create that tour. Please try again.'
    );
  }
}
