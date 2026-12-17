// Server-side review moderation operations for the admin BFF routes.

import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  isObjectId,
  validateReviewDeleteReason,
  validateReviewListQuery,
  validateReviewModerationStatus,
  validateReviewReportDecision,
  validateReviewReportListQuery,
} from './reviews.js';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

// Reviews reference a tour or attraction by id, and the API does not populate
// those relations. Resolve names once per request through the public content
// endpoints so the admin tables can name the reviewed target.
function createTargetResolver(session) {
  const cache = new Map();

  return async function resolveTarget(review) {
    if (!review || typeof review !== 'object') return review;

    const type = review.tour ? 'tour' : review.attraction ? 'attraction' : '';

    if (!type) return review;

    const raw = review[type];
    const id =
      typeof raw === 'string' ? raw : raw?.id || raw?._id || '';

    if (!id || !isObjectId(id)) return review;

    if (raw && typeof raw === 'object') {
      const directName =
        type === 'tour' ? raw.name : raw.attractionName;

      if (directName || raw.slug) {
        return {
          ...review,
          target: {
            type,
            id,
            name: directName || '',
            slug: raw.slug || '',
          },
        };
      }
    }

    const key = `${type}:${id}`;

    if (!cache.has(key)) {
      cache.set(
        key,
        (async () => {
          try {
            const data = await callAdminApi(
              session,
              `/v1/${type === 'tour' ? 'tours' : 'attractions'}/${id}`
            );
            const entity = type === 'tour' ? data?.tour : data?.attraction;

            return {
              type,
              id,
              name:
                (type === 'tour' ? entity?.name : entity?.attractionName) || '',
              slug: entity?.slug || '',
            };
          } catch (error) {
            if (error?.status === 401) throw error;
            return { type, id, name: '', slug: '' };
          }
        })()
      );
    }

    const target = await cache.get(key);
    return { ...review, target };
  };
}

async function hydrateReports(session, reports, resolveTarget) {
  const resolve = resolveTarget || createTargetResolver(session);
  const missingReviewIds = new Set();

  for (const report of reports) {
    if (
      report?.review &&
      typeof report.review === 'string' &&
      isObjectId(report.review)
    ) {
      missingReviewIds.add(report.review);
    }
  }

  const fetchedReviews = new Map();

  await Promise.all(
    [...missingReviewIds].map(async (id) => {
      try {
        const data = await callAdminApi(session, `/v1/reviews/${id}`);
        if (data?.review) fetchedReviews.set(id, data.review);
      } catch (error) {
        if (error?.status === 401) throw error;
      }
    })
  );

  return Promise.all(
    reports.map(async (report) => {
      let review = report?.review;

      if (typeof review === 'string') {
        review = fetchedReviews.get(review) || review;
      }

      if (review && typeof review === 'object') {
        review = await resolve(review);
      }

      return { ...report, review };
    })
  );
}

export async function listAdminReviews(session, input = {}) {
  const validation = validateReviewListQuery(input);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const {
    status,
    rating,
    user,
    attraction,
    tour,
    sortBy,
    page,
    limit,
  } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
  });

  if (status === 'all') {
    params.set('includeHidden', 'true');
  } else if (status) {
    params.set('status', status);
  }

  if (rating !== undefined) params.set('rating', String(rating));
  if (user) params.set('user', user);
  if (attraction) params.set('attraction', attraction);
  if (tour) params.set('tour', tour);

  const data = await callAdminApi(
    session,
    `/v1/reviews?${params.toString()}`
  );
  const pageData = data?.review;

  if (!pageData || !Array.isArray(pageData.results)) {
    throw new AdminBffError(
      'The API returned an unexpected review response.',
      502
    );
  }

  const resolveTarget = createTargetResolver(session);
  const reviews = await Promise.all(
    pageData.results.map((review) => resolveTarget(review))
  );

  return {
    reviews,
    page: Number(pageData.page) || page,
    limit: Number(pageData.limit) || limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminReview(session, reviewId) {
  if (!isObjectId(reviewId)) {
    throw new AdminBffError('Invalid review id', 400);
  }

  const resolveTarget = createTargetResolver(session);
  const reportParams = new URLSearchParams({
    review: reviewId,
    page: '1',
    limit: '100',
  });
  const [reviewData, reportsData] = await Promise.all([
    callAdminApi(session, `/v1/reviews/${reviewId}`),
    callAdminApi(
      session,
      `/v1/reviews/reports?${reportParams.toString()}`
    ).catch((error) => {
      if (error?.status === 404) return null;
      throw error;
    }),
  ]);

  if (!reviewData?.review) {
    throw new AdminBffError('Review not found', 404);
  }

  const review = await resolveTarget(reviewData.review);
  const reportResults = reportsData?.reports?.results;
  const reports = Array.isArray(reportResults)
    ? await hydrateReports(session, reportResults, resolveTarget)
    : [];

  return { review, reports };
}

export async function listAdminReviewReports(session, input = {}) {
  const validation = validateReviewReportListQuery(input);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const { status, reason, review, reporter, page, limit } =
    validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (status) params.set('status', status);
  if (reason) params.set('reason', reason);
  if (review) params.set('review', review);
  if (reporter) params.set('reporter', reporter);

  const data = await callAdminApi(
    session,
    `/v1/reviews/reports?${params.toString()}`
  );
  const pageData = data?.reports;

  if (!pageData || !Array.isArray(pageData.results)) {
    throw new AdminBffError(
      'The API returned an unexpected review report response.',
      502
    );
  }

  const reports = await hydrateReports(session, pageData.results);

  return {
    reports,
    page: Number(pageData.page) || page,
    limit: Number(pageData.limit) || limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function resolveAdminReviewReport(
  session,
  reportId,
  input = {}
) {
  if (!isObjectId(reportId)) {
    throw new AdminBffError('Invalid review report id', 400);
  }

  const validation = validateReviewReportDecision(input);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const data = await callAdminApi(
    session,
    `/v1/reviews/reports/${reportId}`,
    { method: 'PATCH', body: validation.value }
  );

  if (!data?.report) {
    throw new AdminBffError(
      'The API returned an unexpected review report response.',
      502
    );
  }

  return { report: data.report, review: data.review || null };
}

export async function setAdminReviewStatus(session, reviewId, input = {}) {
  if (!isObjectId(reviewId)) {
    throw new AdminBffError('Invalid review id', 400);
  }

  const validation = validateReviewModerationStatus(input);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const data = await callAdminApi(
    session,
    `/v1/reviews/${reviewId}/status`,
    { method: 'PATCH', body: validation.value }
  );

  if (!data?.review) {
    throw new AdminBffError(
      'The API returned an unexpected review response.',
      502
    );
  }

  const resolveTarget = createTargetResolver(session);
  return resolveTarget(data.review);
}

export async function deleteAdminReview(session, reviewId, input = {}) {
  if (!isObjectId(reviewId)) {
    throw new AdminBffError('Invalid review id', 400);
  }

  const validation = validateReviewDeleteReason(input?.reason);

  if (!validation.valid) {
    throw new AdminBffError(validation.message, 400);
  }

  const data = await callAdminApi(session, `/v1/reviews/${reviewId}`, {
    method: 'DELETE',
    body: {
      reason: validation.value || 'Deleted by an administrator',
    },
  });

  return {
    message: data?.message || 'Review deleted successfully',
  };
}
