import { createServerSession } from '../../../lib/server-session.js';
import {
  loadReviewContext,
  resolveReviewActor,
  sendReviewError,
} from '../../../lib/review-server.js';
import {
  validateReviewTarget,
} from '../../../lib/reviews.js';
import { allowMethods } from '../../../lib/server-bff.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET'])) return;

  const targetType = firstQuery(req.query.type);
  const targetId = firstQuery(req.query.id);
  const target = validateReviewTarget({ targetType, targetId });

  if (!target.valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(target.errors)[0],
    });
  }

  const session = createServerSession(req, res);

  try {
    const actor = await resolveReviewActor(session);
    const context = await loadReviewContext(
      session,
      actor,
      target.value.targetType,
      target.value.targetId
    );

    return res.status(200).json({ ok: true, ...context });
  } catch (error) {
    return sendReviewError(
      res,
      error,
      'We could not check your review eligibility. Please try again.'
    );
  }
}
