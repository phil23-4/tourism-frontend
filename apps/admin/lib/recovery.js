// Recovery and audit helpers shared by the admin BFF and browser UI.
//
// Restore requests are decided by a second administrator, deleted records are
// retained for a configurable period, and audit events are immutable. These
// helpers validate operator input and present that state consistently.

import { userDisplayName } from './users.js';

export const DELETED_PAGE_SIZE = 10;
export const AUDIT_PAGE_SIZE = 25;
export const RECOVERY_MAX_PAGE_SIZE = 100;

export const RESTORE_RESOURCE_TYPES = Object.freeze([
  'user',
  'profile',
  'attraction',
  'tour',
  'destination',
  'review',
]);

export const AUDIT_RESOURCE_TYPES = Object.freeze([
  ...RESTORE_RESOURCE_TYPES,
  'review_report',
  'booking',
  'payment',
  'refund',
  'payout',
  'payout_account',
  'session',
]);

export const RESOURCE_TYPE_LABELS = Object.freeze({
  user: 'User',
  profile: 'Profile',
  attraction: 'Attraction',
  tour: 'Tour',
  destination: 'Destination',
  review: 'Review',
  review_report: 'Review report',
  booking: 'Booking',
  payment: 'Payment',
  refund: 'Refund',
  payout: 'Payout',
  payout_account: 'Payout account',
  session: 'Session',
});

export const RESTORE_REQUEST_STATUSES = Object.freeze([
  'pending',
  'approved',
  'rejected',
  'cancelled',
]);

export const RESTORE_REQUEST_STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
});

export const AUDIT_ACTIONS = Object.freeze([
  'content.deleted',
  'content.restored',
  'content.purged',
  'restore.requested',
  'restore.approved',
  'restore.rejected',
  'restore.cancelled',
  'user.deleted',
  'user.anonymized',
  'user.created',
  'user.updated',
  'user.role_changed',
  'user.password_reset_requested',
  'user.deactivated',
  'user.session_revoked',
  'user.sessions_revoked',
  'profile.updated',
  'review.reported',
  'review.report_resolved',
  'review.moderated',
  'auth.registered',
  'auth.registration_attempted',
  'auth.login_succeeded',
  'auth.login_failed',
  'auth.logged_out',
  'auth.token_refreshed',
  'auth.refresh_token_reuse_detected',
  'auth.password_reset_requested',
  'auth.password_reset_completed',
  'auth.password_changed',
  'auth.verification_email_sent',
  'auth.email_verified',
  'auth.account_restore_requested',
  'auth.account_restore_confirmed',
  'auth.session_revoked',
  'auth.sessions_revoked',
  'booking.created',
  'booking.confirmed',
  'booking.cancelled',
  'booking.completed',
  'booking.no_show',
  'booking.expired',
  'payment.created',
  'payment.succeeded',
  'payment.failed',
  'payment.cancelled',
  'payment.captured',
  'payment.refunded',
  'refund.created',
  'refund.completed',
  'refund.failed',
  'payout.created',
  'payout.paid',
  'payout.failed',
  'payout_account.created',
  'payout_account.onboarding_started',
  'payout_account.updated',
]);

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

function parsePagination(raw, defaultLimit) {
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

  if (!Number.isInteger(limit) || limit < 1 || limit > RECOVERY_MAX_PAGE_SIZE) {
    errors.limit = `Choose between 1 and ${RECOVERY_MAX_PAGE_SIZE} items per page`;
  }

  return { errors, page, limit };
}

export function isObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

export function shortId(value, length = 8) {
  const text =
    value && typeof value === 'object'
      ? value.id || value._id || ''
      : value;
  const raw = String(text || '');
  return raw ? raw.slice(-length).toUpperCase() : '';
}

export function relationId(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    return String(value.id || value._id || '');
  }
  return String(value);
}

export function formatRecoveryDateTime(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';
  return DATE_TIME_FORMAT.format(date);
}

export function resourceTypeLabel(type) {
  return RESOURCE_TYPE_LABELS[type] || type || 'Record';
}

export function restoreRequestStatusLabel(status) {
  return RESTORE_REQUEST_STATUS_LABELS[status] || status || 'Request';
}

export function restoreRequestRequesterId(request) {
  return relationId(request?.requestedBy);
}

export function isOwnRestoreRequest(request, currentUserId) {
  return Boolean(
    currentUserId &&
      restoreRequestRequesterId(request) === String(currentUserId)
  );
}

export function restoreRequestCanDecide(request, currentUserId) {
  return (
    request?.status === 'pending' &&
    !isOwnRestoreRequest(request, currentUserId)
  );
}

export function restoreRequestCanCancel(request) {
  return request?.status === 'pending';
}

export function deletedResourceTitle(resourceType, resource) {
  if (!resource) return '';

  if (resourceType === 'user') {
    const name = userDisplayName(resource);
    return name === 'Unknown person'
      ? `User ${shortId(resource.id || resource._id)}`
      : name;
  }

  if (resourceType === 'profile') {
    const info = resource.personal_info || {};
    const name = [info.firstName, info.lastName]
      .map((part) => (typeof part === 'string' ? part.trim() : ''))
      .filter(Boolean)
      .join(' ');
    return name || `Profile ${shortId(resource.id || resource._id)}`;
  }

  if (resourceType === 'attraction') {
    return (
      normalizeText(resource.attractionName) ||
      normalizeText(resource.altName) ||
      `Attraction ${shortId(resource.id || resource._id)}`
    );
  }

  if (resourceType === 'tour') {
    return (
      normalizeText(resource.name) ||
      `Tour ${shortId(resource.id || resource._id)}`
    );
  }

  if (resourceType === 'destination') {
    return (
      normalizeText(resource.name) ||
      `Destination ${shortId(resource.id || resource._id)}`
    );
  }

  if (resourceType === 'review') {
    const text = normalizeText(resource.review);
    return text
      ? `${text.slice(0, 80)}${text.length > 80 ? '…' : ''}`
      : `Review ${shortId(resource.id || resource._id)}`;
  }

  const fallback =
    normalizeText(resource.name) ||
    normalizeText(resource.title) ||
    normalizeText(resource.username) ||
    normalizeText(resource.email);
  return (
    fallback ||
    `${resourceTypeLabel(resourceType)} ${shortId(
      resource.id || resource._id
    )}`
  );
}

export function deletedResourceSubtitle(resourceType, resource) {
  if (!resource) return '';

  if (resourceType === 'user') {
    return (
      normalizeText(resource.email) ||
      normalizeText(resource.role) ||
      relationId(resource)
    );
  }

  if (resourceType === 'profile') {
    const userId = relationId(resource.user);
    return userId ? `User ${shortId(userId)}` : relationId(resource);
  }

  if (resourceType === 'attraction') {
    return (
      normalizeText(resource.category) ||
      (resource.destination
        ? `Destination ${shortId(relationId(resource.destination))}`
        : '') ||
      relationId(resource)
    );
  }

  if (resourceType === 'tour') {
    return (
      normalizeText(resource.category) ||
      normalizeText(resource.difficulty) ||
      (resource.attraction
        ? `Attraction ${shortId(relationId(resource.attraction))}`
        : '') ||
      relationId(resource)
    );
  }

  if (resourceType === 'destination') {
    return normalizeText(resource.slug) || relationId(resource);
  }

  if (resourceType === 'review') {
    const rating = Number.isFinite(Number(resource.rating))
      ? `${resource.rating} / 5`
      : '';
    const status = normalizeText(resource.status);
    return [rating, status].filter(Boolean).join(' · ') || relationId(resource);
  }

  return relationId(resource);
}

function summaryValue(value) {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'object') return relationId(value);
  return String(value);
}

export function deletedResourceSummary(resourceType, resource) {
  if (!resource) return [];

  let pairs = [];

  if (resourceType === 'user') {
    pairs = [
      ['Username', resource.username],
      ['Email', resource.email],
      ['Role', resource.role],
      ['Active', resource.active],
    ];
  } else if (resourceType === 'profile') {
    const info = resource.personal_info || {};
    pairs = [
      ['First name', info.firstName],
      ['Last name', info.lastName],
      ['Age', info.age],
      ['User', resource.user],
      ['Profile status', resource.profile_status],
    ];
  } else if (resourceType === 'attraction') {
    pairs = [
      ['Name', resource.attractionName],
      ['Alternate name', resource.altName],
      ['Category', resource.category],
      ['Slug', resource.slug],
      ['Destination', resource.destination],
    ];
  } else if (resourceType === 'tour') {
    pairs = [
      ['Name', resource.name],
      ['Attraction', resource.attraction],
      ['Category', resource.category],
      ['Difficulty', resource.difficulty],
      ['Price', resource.price],
      ['Currency', resource.currency],
    ];
  } else if (resourceType === 'destination') {
    pairs = [
      ['Name', resource.name],
      ['Slug', resource.slug],
      ['Summary', resource.summary],
    ];
  } else if (resourceType === 'review') {
    pairs = [
      ['Rating', resource.rating],
      ['Author', resource.user],
      ['Tour', resource.tour],
      ['Attraction', resource.attraction],
      ['Status', resource.status],
      ['Review', resource.review],
    ];
  }

  return pairs
    .map(([label, value]) => ({ label, value: summaryValue(value) }))
    .filter((item) => item.value !== '');
}

export function restoreRequestResourceHref(request) {
  if (!request?.resourceType || !request?.resourceId) return null;
  const id = String(request.resourceId);
  const base =
    request.status === 'approved'
      ? {
          user: `/people/${encodeURIComponent(id)}`,
          attraction: `/content/attractions/${encodeURIComponent(id)}`,
          tour: `/content/tours/${encodeURIComponent(id)}`,
          destination: `/content/destinations/${encodeURIComponent(id)}`,
          review: `/reviews/${encodeURIComponent(id)}`,
        }[request.resourceType]
      : `/recovery/deleted/${encodeURIComponent(
          request.resourceType
        )}/${encodeURIComponent(id)}`;

  return base || null;
}

export function auditResourceHref(event) {
  if (!event?.resourceType || !event?.resourceId) return null;
  const type = event.resourceType;
  const id = encodeURIComponent(String(event.resourceId));
  const mapping = {
    user: `/people/${id}`,
    attraction: `/content/attractions/${id}`,
    tour: `/content/tours/${id}`,
    destination: `/content/destinations/${id}`,
    review: `/reviews/${id}`,
    review_report: '/reviews/reports',
    booking: `/bookings/${id}`,
    payment: `/finance/payments/${id}`,
    payout: `/finance/payouts/${id}`,
    payout_account: `/finance/payout-accounts/${id}`,
  };

  return mapping[type] || null;
}

export function validateRestoreRequestListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = pickQuery(input, ['status', 'resourceType']);
  const status = normalizeText(raw.status);
  const resourceType = normalizeText(raw.resourceType);

  if (status) {
    if (RESTORE_REQUEST_STATUSES.includes(status)) {
      value.status = status;
    } else {
      errors.status = 'Unknown restore request status';
    }
  }

  if (resourceType) {
    if (RESTORE_RESOURCE_TYPES.includes(resourceType)) {
      value.resourceType = resourceType;
    } else {
      errors.resourceType = 'Unknown restore resource type';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateRestoreRequestCreateInput(input = {}) {
  const errors = {};
  const value = {};
  const resourceType = normalizeText(input.resourceType);
  const resourceId = normalizeText(input.resourceId);
  const reason = normalizeText(input.reason);

  if (!RESTORE_RESOURCE_TYPES.includes(resourceType)) {
    errors.resourceType = 'Choose a restore resource type';
  } else {
    value.resourceType = resourceType;
  }

  if (!isObjectId(resourceId)) {
    errors.resourceId = 'Choose a valid deleted record';
  } else {
    value.resourceId = resourceId;
  }

  if (reason.length < 5) {
    errors.reason = 'Enter at least 5 characters explaining the restore';
  } else if (reason.length > 500) {
    errors.reason = 'Reason must be 500 characters or fewer';
  } else {
    value.reason = reason;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateRestoreRequestDecisionInput(input = {}) {
  const errors = {};
  const value = {};
  const status = normalizeText(input.status);
  const decisionReason = normalizeText(input.decisionReason);

  if (!['approved', 'rejected'].includes(status)) {
    errors.status = 'Choose approve or reject';
  } else {
    value.status = status;
  }

  if (decisionReason.length > 500) {
    errors.decisionReason = 'Decision reason must be 500 characters or fewer';
  } else if (decisionReason) {
    value.decisionReason = decisionReason;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateDeletedListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = pickQuery(input, ['resourceType', 'page', 'limit']);
  const resourceType = normalizeText(raw.resourceType);
  const pagination = parsePagination(raw, DELETED_PAGE_SIZE);

  if (!RESTORE_RESOURCE_TYPES.includes(resourceType)) {
    errors.resourceType = 'Choose a deleted record type';
  } else {
    value.resourceType = resourceType;
  }

  Object.assign(errors, pagination.errors);
  if (!pagination.errors.page) value.page = pagination.page;
  if (!pagination.errors.limit) value.limit = pagination.limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateDeletedResourceParams(resourceType, id) {
  const errors = {};
  const type = normalizeText(resourceType);
  const recordId = normalizeText(id);

  if (!RESTORE_RESOURCE_TYPES.includes(type)) {
    errors.resourceType = 'Unknown deleted record type';
  }

  if (!isObjectId(recordId)) {
    errors.id = 'Choose a valid deleted record';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { resourceType: type, id: recordId },
  };
}

export function validateAuditListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = pickQuery(input, [
    'action',
    'resourceType',
    'resourceId',
    'batchId',
    'page',
    'limit',
  ]);
  const action = normalizeText(raw.action);
  const resourceType = normalizeText(raw.resourceType);
  const resourceId = normalizeText(raw.resourceId);
  const batchId = normalizeText(raw.batchId);
  const pagination = parsePagination(raw, AUDIT_PAGE_SIZE);

  if (action.length > 100) {
    errors.action = 'Action must be 100 characters or fewer';
  } else if (action) {
    value.action = action;
  }

  if (resourceType) {
    if (AUDIT_RESOURCE_TYPES.includes(resourceType)) {
      value.resourceType = resourceType;
    } else {
      errors.resourceType = 'Unknown audit resource type';
    }
  }

  if (resourceId) {
    if (isObjectId(resourceId)) value.resourceId = resourceId;
    else errors.resourceId = 'Enter a valid resource ID';
  }

  if (batchId.length > 100) {
    errors.batchId = 'Batch ID must be 100 characters or fewer';
  } else if (batchId) {
    value.batchId = batchId;
  }

  Object.assign(errors, pagination.errors);
  if (!pagination.errors.page) value.page = pagination.page;
  if (!pagination.errors.limit) value.limit = pagination.limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}
