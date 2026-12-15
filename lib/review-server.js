// Server-only review helpers used by the same-origin BFF. They combine the
// public target payload (reviews) with the caller's bookings so the UI can show
// a review form only when the completed-booking rule is satisfied.

import { apiRequest } from './api.js';
import { captureException } from './monitoring.js';
import {
  REVIEW_TARGET_LABELS,
  assessReviewEligibility,
  canAuthorReviews,
  canManageReviews,
  canModerateReviews,
  findReviewByAuthor,
  getId,
  reviewTargetApiPath,
  reviewTargetId,
  reviewTargetType,
  reviewEligibilityMessage,
} from './reviews.js';

function reviewError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function resolveReviewActor(session) {
  if (session.user?.id) return session.user;

  const result = await session.request('/v1/users/me');

  if (!result.ok) throw reviewError(401, 'Please sign in again.');
  if (!result.data?.user?.id) {
    throw reviewError(502, 'The API returned an unexpected account response');
  }

  return result.data.user;
}

// Admin callers receive every user's bookings from GET /v1/bookings, so this
// filters to the actor before evaluating eligibility.
async function loadOwnBookings(session, userId) {
  const bookings = [];
  let page = 1;
  let totalPages = 1;
  let guard = 0;

  do {
    const result = await session.request(
      `/v1/bookings?limit=100&page=${page}`
    );

    if (!result.ok) throw reviewError(401, 'Please sign in again.');

    const pageData = result.data?.bookings;

    if (!pageData) {
      throw reviewError(502, 'The API returned an unexpected booking response');
    }

    bookings.push(...(pageData.results || []));
    totalPages = Math.max(1, Number(pageData.totalPages) || 1);
    page += 1;
    guard += 1;
  } while (page <= totalPages && guard < 100);

  return bookings.filter((booking) => getId(booking.user) === userId);
}

function summarizeTarget(targetType, target, targetId) {
  const slug = target.slug;
  const name =
    targetType === 'tour' ? target.name : target.attractionName;

  return {
    type: targetType,
    id: getId(target) || targetId,
    name: name || REVIEW_TARGET_LABELS[targetType],
    slug: slug || null,
    href: slug
      ? targetType === 'tour'
        ? `/tours/${slug}`
        : `/attractions/${slug}`
      : null,
  };
}

function extractTarget(targetType, payload, targetId) {
  const target = targetType === 'tour' ? payload?.tour : payload?.attraction;

  if (!target) {
    throw reviewError(
      404,
      targetType === 'tour' ? 'Tour not found' : 'Attraction not found'
    );
  }

  return target;
}

export async function loadReviewContext(session, actor, targetType, targetId) {
  const [targetPayload, bookings] = await Promise.all([
    apiRequest(reviewTargetApiPath(targetType, targetId)),
    loadOwnBookings(session, actor.id),
  ]);

  const target = extractTarget(targetType, targetPayload, targetId);
  const reviews = Array.isArray(target.reviews) ? target.reviews : [];
  const eligibility = assessReviewEligibility(
    bookings,
    targetType,
    targetId
  );

  return {
    target: summarizeTarget(targetType, target, targetId),
    reviews,
    ratingsAverage: Number(target.ratingsAverage) || 0,
    ratingsQuantity:
      Number.isFinite(Number(target.ratingsQuantity))
        ? Number(target.ratingsQuantity)
        : reviews.length,
    existingReview: findReviewByAuthor(reviews, actor.id),
    eligible: eligibility.eligible,
    reason: eligibility.reason,
    canAuthor: canAuthorReviews(actor.role),
    canManage: canManageReviews(actor.role),
    canModerate: canModerateReviews(actor.role),
  };
}

export function reviewCreationError(context) {
  if (!context.canAuthor) {
    return reviewError(403, 'This account type cannot write reviews.');
  }

  if (context.existingReview) {
    return reviewError(
      409,
      'You have already reviewed this item. Use update instead.'
    );
  }

  if (!context.eligible) {
    return reviewError(
      403,
      reviewEligibilityMessage(context.reason, context.target?.type)
    );
  }

  return null;
}

async function loadTargetSummary(targetType, targetId) {
  try {
    const payload = await apiRequest(reviewTargetApiPath(targetType, targetId));
    const target = extractTarget(targetType, payload, targetId);
    return summarizeTarget(targetType, target, targetId);
  } catch (error) {
    if (error?.status !== 404) {
      captureException(error, { route: 'review-target-summary' });
    }
    return null;
  }
}

export async function loadMyReviews(session, { page = 1, limit = 10 } = {}) {
  const result = await session.request(
    `/v1/users/me/reviews?page=${page}&limit=${limit}&sortBy=-createdAt`
  );

  if (!result.ok) throw reviewError(401, 'Please sign in again.');

  const pageData = result.data?.review;

  if (!pageData) {
    throw reviewError(502, 'The API returned an unexpected review response');
  }

  const cache = new Map();
  const reviews = await Promise.all(
    (pageData.results || []).map(async (review) => {
      const type = reviewTargetType(review);
      const id = reviewTargetId(review);
      let target = null;

      if (type && id) {
        const key = `${type}:${id}`;

        if (!cache.has(key)) cache.set(key, loadTargetSummary(type, id));
        target = await cache.get(key);
      }

      return { ...review, target };
    })
  );

  return {
    reviews,
    page: Number(pageData.page) || page,
    limit: Number(pageData.limit) || limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export function sendReviewError(
  res,
  error,
  fallback = 'We could not complete that review request. Please try again.'
) {
  const status = Number.isInteger(error?.status) ? error.status : 0;
  const message =
    typeof error?.message === 'string' ? error.message : '';

  if (status === 400) {
    return res.status(400).json({
      ok: false,
      message: message || 'Check the review and try again.',
    });
  }

  if (status === 401) {
    return res.status(401).json({ ok: false, message: 'Please sign in again.' });
  }

  if (status === 403) {
    return res.status(403).json({
      ok: false,
      message: message || 'You do not have permission to do that.',
    });
  }

  if (status === 404) {
    return res.status(404).json({
      ok: false,
      message: message || 'We could not find that review or its target.',
    });
  }

  if (status === 409) {
    return res.status(409).json({
      ok: false,
      message: message || 'That review could not be saved because of a conflict.',
    });
  }

  if (status === 429) {
    return res.status(429).json({
      ok: false,
      message: 'Too many review attempts. Please try again shortly.',
    });
  }

  captureException(error, { route: 'reviews' });

  return res.status(502).json({ ok: false, message: fallback });
}
