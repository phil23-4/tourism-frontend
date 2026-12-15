import { randomUUID } from 'node:crypto';
import { captureException } from '../../../lib/monitoring.js';
import {
  loadReviewContext,
  resolveReviewActor,
  reviewCreationError,
  sendReviewError,
} from '../../../lib/review-server.js';
import {
  validateReviewInput,
  validateReviewTarget,
} from '../../../lib/reviews.js';
import { createServerSession } from '../../../lib/server-session.js';
import { allowMethods, requireSameOrigin } from '../../../lib/server-bff.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const target = validateReviewTarget({
    targetType: body.targetType,
    targetId: body.targetId,
  });
  const content = validateReviewInput(body);

  if (!target.valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(target.errors)[0],
    });
  }

  if (!content.valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(content.errors)[0],
      errors: content.errors,
    });
  }

  const session = createServerSession(req, res);
  const { targetType, targetId } = target.value;

  try {
    const actor = await resolveReviewActor(session);
    const context = await loadReviewContext(session, actor, targetType, targetId);
    const creationError = reviewCreationError(context);

    if (creationError) throw creationError;

    const result = await session.request('/v1/reviews', {
      method: 'POST',
      body: {
        [targetType]: targetId,
        review: content.value.review,
        rating: content.value.rating,
      },
      headers: { 'Idempotency-Key': randomUUID() },
    });

    if (!result.ok) {
      return res.status(401).json({ ok: false, message: 'Please sign in again.' });
    }

    // The mutation already succeeded. If refreshing the target fails, still
    // return the created review and let the client refresh separately.
    let refreshed = null;

    try {
      refreshed = await loadReviewContext(session, actor, targetType, targetId);
    } catch (refreshError) {
      captureException(refreshError, { route: '/api/reviews' });
    }

    return res.status(201).json({
      ok: true,
      review: result.data?.review || null,
      context: refreshed,
    });
  } catch (error) {
    return sendReviewError(
      res,
      error,
      'We could not publish your review. Please try again.'
    );
  }
}
