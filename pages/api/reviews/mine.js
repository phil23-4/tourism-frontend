import { createServerSession } from '../../../lib/server-session.js';
import { loadMyReviews, sendReviewError } from '../../../lib/review-server.js';
import { allowMethods } from '../../../lib/server-bff.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET'])) return;

  const requestedPage = Number(firstQuery(req.query.page));
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const session = createServerSession(req, res);

  try {
    const result = await loadMyReviews(session, { page, limit: 10 });
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendReviewError(
      res,
      error,
      'We could not load your reviews. Please try again.'
    );
  }
}
