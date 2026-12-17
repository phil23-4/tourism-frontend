import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { setAdminReviewStatus } from '../../../../../lib/review-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['PATCH'] });

  if (!context) return;

  const reviewId = firstQuery(req.query.reviewId);
  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const review = await setAdminReviewStatus(context.session, reviewId, {
      status: typeof body.status === 'string' ? body.status : '',
      reason: typeof body.reason === 'string' ? body.reason : '',
    });
    return res.status(200).json({ ok: true, review });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not update that review. Please try again.'
    );
  }
}
