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
  'user',
  'profile',
  'attraction',
  'tour',
  'destination',
  'review',
  'review_report',
  'booking',
  'payment',
  'payment_dispute',
  'refund',
  'payout',
  'payout_account',
  'session',
  'role',
  'bulk_operation',
  'approval_request',
  'export_job',
  'saved_report_view',
  'notification',
  'notification_template',
  'support_ticket',
  'support_message',
  'webhook_event',
  'settlement_report',
  'reconciliation_run',
  'reconciliation_exception',
  'media_asset',
  'deletion_batch',
  'security_policy',
  'announcement',
  'promo_code',
  'gift_card',
  'gift_card_order',
  'gift_card_order_reversal',
  'gift_card_order_exception',
  'invoice',
  'invoice_share_link',
  'credit_note',
  'deposit_schedule',
  'job_lock',
]);

// The API now validates the full audit taxonomy, so the filter list mirrors
// every resource type the audit events endpoint can emit.
export const AUDIT_FILTER_RESOURCE_TYPES = Object.freeze([
  ...AUDIT_RESOURCE_TYPES,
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
  role: 'Role',
  bulk_operation: 'Bulk operation',
  approval_request: 'Approval request',
  export_job: 'Export job',
  saved_report_view: 'Saved report view',
  notification: 'Notification',
  notification_template: 'Notification template',
  support_ticket: 'Support ticket',
  support_message: 'Support message',
  webhook_event: 'Webhook event',
  settlement_report: 'Settlement report',
  reconciliation_run: 'Reconciliation run',
  reconciliation_exception: 'Reconciliation exception',
  media_asset: 'Media asset',
  deletion_batch: 'Deletion batch',
  security_policy: 'Security policy',
  announcement: 'Announcement',
  promo_code: 'Promo code',
  gift_card: 'Gift card',
  gift_card_order: 'Gift card order',
  gift_card_order_reversal: 'Gift card order reversal',
  gift_card_order_exception: 'Gift card order exception',
  invoice: 'Invoice',
  invoice_share_link: 'Invoice share link',
  credit_note: 'Credit note',
  deposit_schedule: 'Deposit schedule',
  job_lock: 'Job lock',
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
  'deletion_batch.retry_requested',
  'deletion_batch.restored',
  'deletion_batch.purged',
  'user.deleted',
  'user.anonymized',
  'user.created',
  'user.updated',
  'user.role_changed',
  'user.password_reset_requested',
  'user.session_revoked',
  'user.sessions_revoked',
  'user.deactivated',
  'profile.updated',
  'role.created',
  'role.updated',
  'role.deleted',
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
  'auth.email_change_requested',
  'auth.email_change_completed',
  'auth.email_change_cancelled',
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
  'payment.requires_reconciliation',
  'payment.dispute_opened',
  'payment.dispute_updated',
  'payment.dispute_resolved',
  'refund.created',
  'refund.completed',
  'refund.failed',
  'refund.requires_reconciliation',
  'payout.created',
  'payout.paid',
  'payout.reversed',
  'payout.failed',
  'payout_account.created',
  'payout_account.onboarding_started',
  'payout_account.updated',
  'bulk_operation.created',
  'bulk_operation.started',
  'bulk_operation.cancel_requested',
  'bulk_operation.completed',
  'bulk_operation.partially_failed',
  'bulk_operation.failed',
  'bulk_operation.cancelled',
  'bulk_operation.item_retried',
  'approval.requested',
  'approval.vote_recorded',
  'approval.approved',
  'approval.rejected',
  'approval.cancelled',
  'approval.expired',
  'export.created',
  'export.completed',
  'export.failed',
  'export.downloaded',
  'export.expired',
  'report_view.created',
  'report_view.updated',
  'report_view.deleted',
  'job.lock_released',
  'notification.retried',
  'notification_template.created',
  'notification_template.updated',
  'notification_template.published',
  'notification_template.archived',
  'notification_template.resent',
  'support.ticket_created',
  'support.ticket_assigned',
  'support.ticket_status_changed',
  'support.ticket_priority_changed',
  'support.reply_sent',
  'webhook.replayed',
  'webhook.replay_failed',
  'reconciliation.imported',
  'reconciliation.run_completed',
  'reconciliation.exception_resolved',
  'media.uploaded',
  'media.attached',
  'media.detached',
  'media.updated',
  'media.deleted',
  'media.orphan_cleanup_started',
  'media.orphan_cleanup_completed',
  'security.mfa_enabled',
  'security.mfa_disabled',
  'security.mfa_policy_updated',
  'security.mfa_challenge_created',
  'security.mfa_challenge_failed',
  'security.mfa_recovery_code_used',
  'security.mfa_recovery_codes_regenerated',
  'security.sso_identity_created',
  'security.sso_identity_deleted',
  'security.ip_allowlist_updated',
  'security.ip_access_denied',
  'security.session_policy_updated',
  'security.audit_retention_updated',
  'security.policy_updated',
  'security.audit_export_created',
  'announcement.created',
  'announcement.updated',
  'announcement.scheduled',
  'announcement.cancelled',
  'announcement.sent',
  'promo_code.created',
  'promo_code.updated',
  'promo_code.deactivated',
  'gift_card.issued',
  'gift_card.updated',
  'gift_card.credit_restored',
  'gift_card.voided',
  'gift_card.order_created',
  'gift_card.order_failed',
  'gift_card.order_fulfilled',
  'gift_card.reversal_recorded',
  'gift_card.exception_recorded',
  'gift_card.exception_resolved',
  'invoice.issued',
  'invoice.voided',
  'invoice.share_created',
  'invoice.share_revoked',
  'credit_note.issued',
  'deposit_schedule.created',
  'deposit_schedule.deposit_paid',
  'deposit_schedule.completed',
  'deposit_schedule.cancelled',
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
    media_asset: '/media',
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
    if (AUDIT_FILTER_RESOURCE_TYPES.includes(resourceType)) {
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
