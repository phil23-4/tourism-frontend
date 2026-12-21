// Client-safe helpers for the admin approvals list/detail and decisions.

import { isObjectId } from './recovery.js';

export const APPROVAL_STATUSES = Object.freeze([
  'pending',
  'approved',
  'rejected',
  'cancelled',
  'expired',
]);

export const APPROVAL_STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  expired: 'Expired',
});

export const APPROVAL_STATUS_TONES = Object.freeze({
  pending: 'warning',
  approved: 'positive',
  rejected: 'danger',
  cancelled: 'neutral',
  expired: 'neutral',
});

export const APPROVAL_PAGE_SIZE = 25;

export function approvalStatusLabel(status) {
  return APPROVAL_STATUS_LABELS[status] || status || 'Approval';
}

export function approvalStatusTone(status) {
  return APPROVAL_STATUS_TONES[status] || 'neutral';
}

export function approvalActionLabel(action) {
  if (action === 'deletion_batches.restore') return 'Restore deletion batch';
  if (action === 'deletion_batches.purge') return 'Purge deletion batch';
  if (!action) return 'Approval request';

  return String(action)
    .replace(/[._]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function parsePage(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 ? number : null;
}

export function validateApprovalListQuery(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const value = { page: 1, limit: APPROVAL_PAGE_SIZE };
  const status = text(source.status);
  const action = text(source.action);
  const operation = text(source.operation);

  if (status) {
    if (!APPROVAL_STATUSES.includes(status)) {
      errors.status = 'Choose a known approval status';
    } else {
      value.status = status;
    }
  }

  if (action) {
    if (action.length > 100) errors.action = 'Action must be 100 characters or fewer';
    else value.action = action;
  }

  if (operation) {
    if (!isObjectId(operation)) errors.operation = 'Enter a valid operation ID';
    else value.operation = operation;
  }

  const page = parsePage(source.page, 1);
  const limit = parsePage(source.limit, APPROVAL_PAGE_SIZE);

  if (page === null) errors.page = 'Page must be a positive whole number';
  else value.page = page;

  if (limit === null || limit > 100) {
    errors.limit = 'Limit must be a whole number between 1 and 100';
  } else {
    value.limit = limit;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

// The API accepts a reason for either decision, but a rejection without one
// makes the audit trail much less useful for the requester. Keep that rule in
// the BFF as well as in the dialog.
export function validateApprovalDecisionInput(input = {}, decision = 'approve') {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const reason = text(source.reason);
  const value = { reason: reason || null };

  if (reason.length > 1000) {
    errors.reason = 'Reason must be 1000 characters or fewer';
  }

  if (decision === 'reject' && !reason) {
    errors.reason = 'Give a reason for rejecting this request';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}
