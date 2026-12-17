import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  deleteAdminReview,
  getAdminReview,
} from '../../../../../lib/review-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'DELETE'],
  });

  if (!context) return;

  const reviewId = firstQuery(req.query.reviewId);

  if (req.method === 'GET') {
    try {
      const result = await getAdminReview(context.session, reviewId);
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load that review. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const result = await deleteAdminReview(context.session, reviewId, {
      reason: typeof body.reason === 'string' ? body.reason : '',
    });
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not delete that review. Please try again.'
    );
  }
}
