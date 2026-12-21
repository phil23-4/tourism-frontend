// Server-side deletion-batch list/detail/action operations for the admin BFF.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import { normalizeIds } from './recovery-server.js';
import {
  isDeletionBatchId,
  validateDeletionBatchActionInput,
  validateDeletionBatchListQuery,
} from './deletion-batches.js';

export const DELETION_BATCHES_API = '/v1/admin/deletion-batches';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function invalidBatchId() {
  return new AdminBffError('Invalid deletion batch id', 400, 'VALIDATION_ERROR');
}

function unexpected(message) {
  return new AdminBffError(message, 502);
}

export async function listAdminDeletionBatches(session, input = {}) {
  const validation = validateDeletionBatchListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit, status, rootResourceType, actorId, from, to } =
    validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (status) params.set('status', status);
  if (rootResourceType) params.set('rootResourceType', rootResourceType);
  if (actorId) params.set('actorId', actorId);
  if (from) params.set('from', from);
  if (to) params.set('to', to);

  const data = await callAdminApi(
    session,
    `${DELETION_BATCHES_API}?${params.toString()}`
  );
  const pageData = data?.batches;

  if (!pageData || !Array.isArray(pageData.results)) {
    throw unexpected('The API returned an unexpected deletion-batch list response.');
  }

  return {
    batches: pageData.results
      .filter((entry) => entry && typeof entry === 'object')
      .map((entry) => normalizeIds(entry)),
    page: Math.max(1, Number(pageData.page) || page),
    limit: Math.max(1, Number(pageData.limit) || limit),
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminDeletionBatch(session, batchId) {
  if (!isDeletionBatchId(batchId)) throw invalidBatchId();

  const data = await callAdminApi(
    session,
    `${DELETION_BATCHES_API}/${encodeURIComponent(batchId)}`
  );

  if (!data?.batch || typeof data.batch !== 'object') {
    throw unexpected('The API returned an unexpected deletion-batch response.');
  }

  return {
    batch: normalizeIds(data.batch),
    rootResource:
      data.rootResource && typeof data.rootResource === 'object'
        ? normalizeIds(data.rootResource)
        : null,
    resources: Array.isArray(data.resources)
      ? data.resources.map(normalizeIds)
      : [],
    summary:
      data.summary && typeof data.summary === 'object'
        ? data.summary
        : { total: 0, byType: {}, byState: {} },
    auditEvents: Array.isArray(data.auditEvents)
      ? data.auditEvents.map(normalizeIds)
      : [],
    auditEventCount: Math.max(0, Number(data.auditEventCount) || 0),
    restoreRequests: Array.isArray(data.restoreRequests)
      ? data.restoreRequests.map(normalizeIds)
      : [],
  };
}

export async function requestAdminDeletionBatchAction(
  session,
  batchId,
  action,
  input = {}
) {
  if (!isDeletionBatchId(batchId)) throw invalidBatchId();

  if (!['restore', 'purge'].includes(action)) {
    throw new AdminBffError('Unknown deletion-batch action', 400, 'VALIDATION_ERROR');
  }

  const validation = validateDeletionBatchActionInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${DELETION_BATCHES_API}/${encodeURIComponent(batchId)}/${action}`,
    {
      method: 'POST',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  if (!data?.operation || typeof data.operation !== 'object') {
    throw unexpected('The API returned an unexpected deletion-batch action response.');
  }

  return normalizeIds(data.operation);
}
