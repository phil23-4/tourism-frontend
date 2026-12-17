import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  DESTINATION_FORM_SPEC,
  createAdminDestination,
  listAdminDestinations,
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
      const result = await listAdminDestinations(context.session, req.query);
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load destinations. Please try again.'
      );
    }
  }

  try {
    const formData = await readContentMultipart(
      req,
      DESTINATION_FORM_SPEC
    );
    const destination = await createAdminDestination(
      context.session,
      formData
    );
    return res.status(201).json({ ok: true, destination });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not create that destination. Please try again.'
    );
  }
}
