// Review moderation domain helpers shared by the admin BFF and browser UI.
//
// The API owns review eligibility, moderation state and rating caches. These
// helpers mirror its query/decision input rules and present review/report state
// consistently across the queue and detail screens.

export const REVIEW_STATUSES = Object.freeze([
  'published',
  'flagged',
  'hidden',
]);

export const REVIEW_STATUS_LABELS = Object.freeze({
  published: 'Published',
  flagged: 'Flagged',
  hidden: 'Hidden',
});

export const REVIEW_STATUS_FILTERS = Object.freeze([
  'all',
  ...REVIEW_STATUSES,
]);

export const REVIEW_STATUS_FILTER_LABELS = Object.freeze({
  all: 'All',
  ...REVIEW_STATUS_LABELS,
});

export const REVIEW_REPORT_STATUSES = Object.freeze([
  'pending',
  'resolved',
  'dismissed',
]);

export const REVIEW_REPORT_STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
});

export const REVIEW_REPORT_REASONS = Object.freeze([
  'spam',
  'abuse',
  'off_topic',
  'false_information',
  'other',
]);

export const REVIEW_REPORT_REASON_LABELS = Object.freeze({
  spam: 'Spam',
  abuse: 'Abuse',
  off_topic: 'Off topic',
  false_information: 'False information',
  other: 'Other',
});

export const REVIEW_REPORT_ACTIONS = Object.freeze([
  'hide',
  'restore',
  'none',
]);

export const REVIEW_REPORT_ACTION_LABELS = Object.freeze({
  hide: 'Hide the review',
  restore: 'Restore the review',
  none: 'Leave the review unchanged',
});

export const REVIEW_SORT_VALUES = Object.freeze([
  'rating',
  '-rating',
  'createdAt',
  '-createdAt',
  'popularity',
]);

export const REVIEW_SORT_OPTIONS = Object.freeze([
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: '-rating', label: 'Highest rated' },
  { value: 'rating', label: 'Lowest rated' },
]);

export const REVIEW_PAGE_SIZE = 10;
export const REVIEW_MAX_PAGE_SIZE = 50;
export const REVIEW_REPORT_PAGE_SIZE = 10;
export const REVIEW_REPORT_MAX_PAGE_SIZE = 50;

export const REVIEW_MODERATION_REASON_MAX_LENGTH = 500;
export const REVIEW_REPORT_RESOLUTION_MAX_LENGTH = 1000;

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function pickQuery(input, keys) {
  const values = {};

  for (const key of keys) {
    values[key] = firstQueryValue(input?.[key]);
  }

  return values;
}

function parsePagination(raw, { defaultLimit, maxLimit }) {
  const errors = {};
  const page =
    raw.page === undefined || raw.page === null || raw.page === ''
      ? 1
      : Number(raw.page);
  const limit =
    raw.limit === undefined || raw.limit === null || raw.limit === ''
      ? defaultLimit
      : Number(raw.limit);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > maxLimit) {
    errors.limit = `Choose between 1 and ${maxLimit} items per page`;
  }

  return { errors, page, limit };
}

export function isObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

export function reviewStatusLabel(status) {
  return REVIEW_STATUS_LABELS[status] || status || 'Review';
}

export function reviewReportStatusLabel(status) {
  return REVIEW_REPORT_STATUS_LABELS[status] || status || 'Unknown status';
}

export function reviewReportReasonLabel(reason) {
  return REVIEW_REPORT_REASON_LABELS[reason] || reason || 'Unknown reason';
}

export function reviewReportActionLabel(action) {
  return REVIEW_REPORT_ACTION_LABELS[action] || action || 'No review change';
}

export function validateReviewListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = pickQuery(input, [
    'status',
    'rating',
    'user',
    'attraction',
    'tour',
    'sortBy',
    'page',
    'limit',
  ]);

  const status = normalizeText(raw.status);
  const rating =
    raw.rating === undefined || raw.rating === null || raw.rating === ''
      ? null
      : Number(raw.rating);
  const sortBy = normalizeText(raw.sortBy) || '-createdAt';
  const pagination = parsePagination(raw, {
    defaultLimit: REVIEW_PAGE_SIZE,
    maxLimit: REVIEW_MAX_PAGE_SIZE,
  });

  if (status) {
    if (REVIEW_STATUS_FILTERS.includes(status)) {
      value.status = status;
    } else {
      errors.status = 'Unknown review status';
    }
  }

  if (rating !== null) {
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      errors.rating = 'Choose a rating between 1 and 5';
    } else {
      value.rating = rating;
    }
  }

  for (const key of ['user', 'attraction', 'tour']) {
    const id = normalizeText(raw[key]);

    if (id) {
      if (isObjectId(id)) {
        value[key] = id;
      } else {
        errors[key] = `Choose a valid ${key}`;
      }
    }
  }

  if (!REVIEW_SORT_VALUES.includes(sortBy)) {
    errors.sortBy = 'Choose a valid sort order';
  } else {
    value.sortBy = sortBy;
  }

  Object.assign(errors, pagination.errors);

  if (!pagination.errors.page) value.page = pagination.page;
  if (!pagination.errors.limit) value.limit = pagination.limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateReviewReportListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = pickQuery(input, [
    'status',
    'reason',
    'review',
    'reporter',
    'page',
    'limit',
  ]);
  const status = normalizeText(raw.status);
  const reason = normalizeText(raw.reason);
  const pagination = parsePagination(raw, {
    defaultLimit: REVIEW_REPORT_PAGE_SIZE,
    maxLimit: REVIEW_REPORT_MAX_PAGE_SIZE,
  });

  if (status) {
    if (REVIEW_REPORT_STATUSES.includes(status)) {
      value.status = status;
    } else {
      errors.status = 'Unknown report status';
    }
  }

  if (reason) {
    if (REVIEW_REPORT_REASONS.includes(reason)) {
      value.reason = reason;
    } else {
      errors.reason = 'Unknown report reason';
    }
  }

  for (const key of ['review', 'reporter']) {
    const id = normalizeText(raw[key]);

    if (id) {
      if (isObjectId(id)) {
        value[key] = id;
      } else {
        errors[key] = `Choose a valid ${key}`;
      }
    }
  }

  Object.assign(errors, pagination.errors);

  if (!pagination.errors.page) value.page = pagination.page;
  if (!pagination.errors.limit) value.limit = pagination.limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateReviewModerationStatus(input = {}) {
  const errors = {};
  const value = {};
  const status = normalizeText(input.status);
  const reason = normalizeText(input.reason);

  if (!['published', 'hidden'].includes(status)) {
    errors.status = 'Choose published or hidden';
  } else {
    value.status = status;
  }

  if (reason.length > REVIEW_MODERATION_REASON_MAX_LENGTH) {
    errors.reason = `Reason must be ${REVIEW_MODERATION_REASON_MAX_LENGTH} characters or fewer`;
  } else if (reason) {
    value.reason = reason;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateReviewReportDecision(input = {}) {
  const errors = {};
  const value = {};
  const status = normalizeText(input.status);
  const actionInput = normalizeText(input.action);
  const resolution = normalizeText(input.resolution);

  if (!['resolved', 'dismissed'].includes(status)) {
    errors.status = 'Choose resolved or dismissed';
  } else {
    value.status = status;
  }

  const action =
    actionInput ||
    (status === 'resolved' ? 'hide' : status === 'dismissed' ? 'none' : '');

  if (!REVIEW_REPORT_ACTIONS.includes(action)) {
    errors.action = 'Choose hide, restore or none';
  } else {
    value.action = action;
  }

  if (resolution.length > REVIEW_REPORT_RESOLUTION_MAX_LENGTH) {
    errors.resolution = `Resolution must be ${REVIEW_REPORT_RESOLUTION_MAX_LENGTH} characters or fewer`;
  } else if (resolution) {
    value.resolution = resolution;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateReviewDeleteReason(input) {
  const reason = normalizeText(input);

  if (reason.length > REVIEW_MODERATION_REASON_MAX_LENGTH) {
    return {
      valid: false,
      message: `Reason must be ${REVIEW_MODERATION_REASON_MAX_LENGTH} characters or fewer`,
      value: '',
    };
  }

  return { valid: true, message: '', value: reason };
}

export function reviewAuthorName(review) {
  if (!review || typeof review !== 'object') return 'Deleted user';

  if (review.user && typeof review.user === 'object' && review.user.username) {
    return review.user.username;
  }

  if (review.authorSnapshot?.username) {
    return review.authorSnapshot.username;
  }

  return 'Deleted user';
}

export function getReviewTarget(review) {
  if (review?.target && typeof review.target === 'object') {
    return review.target;
  }

  return null;
}

export function reviewTargetType(review) {
  const target = getReviewTarget(review);

  if (target?.type) return target.type;
  if (review?.tour) return 'tour';
  if (review?.attraction) return 'attraction';
  return '';
}

export function reviewTargetTypeLabel(type) {
  if (type === 'tour') return 'Tour';
  if (type === 'attraction') return 'Attraction';
  return 'Target';
}

export function reviewTargetLabel(review) {
  const target = getReviewTarget(review);

  if (target?.name) return target.name;

  const type = reviewTargetType(review);
  return type ? `${reviewTargetTypeLabel(type)} unavailable` : 'Target unavailable';
}

export function reviewTargetPublicPath(review) {
  const target = getReviewTarget(review);

  if (!target?.slug) return '';
  if (target.type === 'tour') return `/tours/${encodeURIComponent(target.slug)}`;
  if (target.type === 'attraction') {
    return `/attractions/${encodeURIComponent(target.slug)}`;
  }
  return '';
}

export function getReviewReference(review) {
  const id = typeof review?.id === 'string' ? review.id : '';
  return id ? id.slice(-8).toUpperCase() : '';
}

export function truncateText(value, maxLength = 140) {
  const text = typeof value === 'string' ? value.trim() : '';
  const max = Number.isInteger(maxLength) && maxLength > 1 ? maxLength : 140;

  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function formatReviewDateTime(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';
  return DATE_TIME_FORMAT.format(date);
}

export function getReportReview(report) {
  if (report?.review && typeof report.review === 'object') return report.review;
  return null;
}

export function getReportReviewId(report) {
  if (!report?.review) return '';
  if (typeof report.review === 'string') return report.review;
  return report.review.id || report.review._id || '';
}

export function reportReporterName(report) {
  if (!report?.reporter || typeof report.reporter !== 'object') {
    return 'Unknown reporter';
  }

  return (
    report.reporter.username ||
    report.reporter.email ||
    report.reporter.id ||
    'Unknown reporter'
  );
}
