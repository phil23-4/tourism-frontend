import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  ATTRACTION_FORM_SPEC,
  createAdminAttraction,
  listAdminAttractions,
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
      const result = await listAdminAttractions(context.session, req.query);
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load attractions. Please try again.'
      );
    }
  }

  try {
    const formData = await readContentMultipart(
      req,
      ATTRACTION_FORM_SPEC
    );
    const attraction = await createAdminAttraction(
      context.session,
      formData
    );
    return res.status(201).json({ ok: true, attraction });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not create that attraction. Please try again.'
    );
  }
}
