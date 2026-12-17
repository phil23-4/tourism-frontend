import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { listAdminReviews } from '../../../../lib/review-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const result = await listAdminReviews(context.session, req.query);
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load reviews. Please try again.'
    );
  }
}
