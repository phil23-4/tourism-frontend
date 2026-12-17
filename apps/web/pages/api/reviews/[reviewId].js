import { captureException } from '../../../lib/monitoring.js';
import {
  loadReviewContext,
  resolveReviewActor,
  sendReviewError,
} from '../../../lib/review-server.js';
import {
  isObjectId,
  reviewAuthorId,
  reviewTargetId,
  reviewTargetType,
  validateReviewUpdate,
} from '../../../lib/reviews.js';
import { createServerSession } from '../../../lib/server-session.js';
import { allowMethods, requireSameOrigin } from '../../../lib/server-bff.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['PATCH', 'DELETE'])) return;
  if (!requireSameOrigin(req, res)) return;

  const reviewId = firstQuery(req.query.reviewId);

  if (!isObjectId(reviewId)) {
    return res.status(400).json({ ok: false, message: 'Invalid review id' });
  }

  const session = createServerSession(req, res);

  try {
    const actor = await resolveReviewActor(session);

    if (req.method === 'PATCH') {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const update = validateReviewUpdate(body);

      if (!update.valid) {
        return res.status(400).json({
          ok: false,
          message: Object.values(update.errors)[0],
          errors: update.errors,
        });
      }

      const result = await session.request(`/v1/reviews/${reviewId}`, {
        method: 'PATCH',
        body: update.value,
      });

      if (!result.ok) {
        return res.status(401).json({ ok: false, message: 'Please sign in again.' });
      }

      const review = result.data?.review || null;
      const targetType = reviewTargetType(review);
      const targetId = reviewTargetId(review);
      let context = null;

      if (targetType && targetId) {
        try {
          context = await loadReviewContext(session, actor, targetType, targetId);
        } catch (refreshError) {
          captureException(refreshError, { route: '/api/reviews/[reviewId]' });
        }
      }

      return res.status(200).json({ ok: true, review, context });
    }

    // Fetch first so we know which target to refresh after a successful
    // deletion. The public client only deletes the traveller's own review.
    const existing = await session.request(`/v1/reviews/${reviewId}`);

    if (!existing.ok) {
      return res.status(401).json({ ok: false, message: 'Please sign in again.' });
    }

    const existingReview = existing.data?.review || null;

    if (!existingReview || reviewAuthorId(existingReview) !== actor.id) {
      return res.status(403).json({
        ok: false,
        message: 'You can only delete your own reviews.',
      });
    }

    const targetType = reviewTargetType(existingReview);
    const targetId = reviewTargetId(existingReview);

    const result = await session.request(`/v1/reviews/${reviewId}`, {
      method: 'DELETE',
      body: { reason: 'Deleted from the website review list' },
    });

    if (!result.ok) {
      return res.status(401).json({ ok: false, message: 'Please sign in again.' });
    }

    let context = null;

    if (targetType && targetId) {
      try {
        context = await loadReviewContext(session, actor, targetType, targetId);
      } catch (refreshError) {
        captureException(refreshError, { route: '/api/reviews/[reviewId]' });
      }
    }

    return res.status(200).json({ ok: true, context });
  } catch (error) {
    return sendReviewError(
      res,
      error,
      'We could not update your review. Please try again.'
    );
  }
}
