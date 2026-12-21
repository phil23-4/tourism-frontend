// Client-safe helpers for the deletion-batch list/detail and its actions.

import { isObjectId } from './recovery.js';

export const DELETION_BATCH_STATUSES = Object.freeze([
  'in_progress',
  'completed',
  'failed',
]);

export const DELETION_BATCH_STATUS_LABELS = Object.freeze({
  in_progress: 'In progress',
  completed: 'Completed',
  failed: 'Failed',
});

export const DELETION_BATCH_STATUS_TONES = Object.freeze({
  in_progress: 'warning',
  completed: 'positive',
  failed: 'danger',
});

export const DELETION_BATCH_RESOURCE_TYPES = Object.freeze([
  'user',
  'profile',
  'attraction',
  'tour',
  'destination',
  'review',
]);

export const DELETION_RESOURCE_STATE_LABELS = Object.freeze({
  deleted: 'Deleted',
  restored: 'Restored',
  purged: 'Purged',
  linked: 'Linked',
});

export const DELETION_RESOURCE_STATE_TONES = Object.freeze({
  deleted: 'warning',
  restored: 'positive',
  purged: 'danger',
  linked: 'neutral',
});

export const DELETION_BATCH_PAGE_SIZE = 25;

export function deletionBatchStatusLabel(status) {
  return DELETION_BATCH_STATUS_LABELS[status] || status || 'Batch';
}

export function deletionBatchStatusTone(status) {
  return DELETION_BATCH_STATUS_TONES[status] || 'neutral';
}

export function deletionResourceStateLabel(state) {
  return DELETION_RESOURCE_STATE_LABELS[state] || state || 'Unknown';
}

export function deletionResourceStateTone(state) {
  return DELETION_RESOURCE_STATE_TONES[state] || 'neutral';
}

export function deletionBatchActionLabel(action) {
  if (action === 'restore') return 'Restore batch';
  if (action === 'purge') return 'Purge batch';
  return 'Batch action';
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function parsePage(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 ? number : null;
}

function parseIso(value) {
  if (!value) return { value: '' };
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? { error: 'Enter a valid date' }
    : { value: date.toISOString() };
}

export function validateDeletionBatchListQuery(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const value = { page: 1, limit: DELETION_BATCH_PAGE_SIZE };
  const status = text(source.status);
  const rootResourceType = text(source.rootResourceType);
  const actorId = text(source.actorId);

  if (status) {
    if (!DELETION_BATCH_STATUSES.includes(status)) {
      errors.status = 'Choose a known deletion-batch status';
    } else {
      value.status = status;
    }
  }

  if (rootResourceType) {
    if (!DELETION_BATCH_RESOURCE_TYPES.includes(rootResourceType)) {
      errors.rootResourceType = 'Choose a known resource type';
    } else {
      value.rootResourceType = rootResourceType;
    }
  }

  if (actorId) {
    if (!isObjectId(actorId)) errors.actorId = 'Enter a valid actor ID';
    else value.actorId = actorId;
  }

  const from = parseIso(text(source.from));
  const to = parseIso(text(source.to));

  if (from.error) errors.from = from.error;
  else if (from.value) value.from = from.value;

  if (to.error) errors.to = to.error;
  else if (to.value) value.to = to.value;

  const page = parsePage(source.page, 1);
  const limit = parsePage(source.limit, DELETION_BATCH_PAGE_SIZE);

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

export function validateDeletionBatchActionInput(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const reason = text(source.reason);
  const errors = {};

  if (reason.length > 1000) {
    errors.reason = 'Reason must be 1000 characters or fewer';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { reason: reason || null },
  };
}

export function isDeletionBatchId(value) {
  const raw = text(value);
  return raw.length > 0 && raw.length <= 100;
}

export function formatDeletionBatchResourceCounts(counts) {
  if (!counts || typeof counts !== 'object') return '0 resources';

  const total = Math.max(0, Number(counts.total) || 0);
  const byType =
    counts.byType && typeof counts.byType === 'object' ? counts.byType : {};
  const parts = Object.entries(byType)
    .filter(([, count]) => Number(count) > 0)
    .map(([type, count]) => `${type} ${count}`);

  return parts.length
    ? `${total} ${total === 1 ? 'resource' : 'resources'} · ${parts.join(', ')}`
    : `${total} ${total === 1 ? 'resource' : 'resources'}`;
}
