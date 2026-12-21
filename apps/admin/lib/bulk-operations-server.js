// Server-side bulk-operation list/action-catalogue/create/detail operations.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import { isObjectId } from './recovery.js';
import { normalizeIds } from './recovery-server.js';
import {
  normalizeBulkAction,
  validateBulkOperationActionInput,
  validateBulkOperationCreateInput,
  validateBulkOperationListQuery,
} from './bulk-operations.js';

export const BULK_OPERATIONS_API = '/v1/admin/bulk-operations';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function invalidOperationId() {
  return new AdminBffError('Invalid bulk operation id', 400, 'VALIDATION_ERROR');
}

function unexpected(message) {
  return new AdminBffError(message, 502);
}

function operationEntity(raw, message) {
  if (!raw || typeof raw !== 'object') throw unexpected(message);
  const operation = normalizeIds(raw);
  if (!operation.id) throw unexpected(message);
  return operation;
}

export async function listAdminBulkOperations(session, input = {}) {
  const validation = validateBulkOperationListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit, status, action, requestedBy } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (status) params.set('status', status);
  if (action) params.set('action', action);
  if (requestedBy) params.set('requestedBy', requestedBy);

  const data = await callAdminApi(
    session,
    `${BULK_OPERATIONS_API}?${params.toString()}`
  );
  const pageData = data?.operations;

  if (!pageData || !Array.isArray(pageData.results)) {
    throw unexpected('The API returned an unexpected bulk operations list response.');
  }

  return {
    operations: pageData.results
      .filter((entry) => entry && typeof entry === 'object')
      .map((entry) => normalizeIds(entry)),
    page: Math.max(1, Number(pageData.page) || page),
    limit: Math.max(1, Number(pageData.limit) || limit),
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function listAdminBulkActions(session) {
  const data = await callAdminApi(
    session,
    `${BULK_OPERATIONS_API}/actions`
  );

  if (!Array.isArray(data?.actions)) {
    throw unexpected('The API returned an unexpected bulk action catalogue response.');
  }

  const actions = data.actions.map(normalizeBulkAction);

  if (actions.some((action) => !action)) {
    throw unexpected('The API returned an invalid bulk action descriptor.');
  }

  return { actions };
}

export async function getAdminBulkOperation(session, operationId) {
  if (!isObjectId(operationId)) throw invalidOperationId();

  const data = await callAdminApi(
    session,
    `${BULK_OPERATIONS_API}/${encodeURIComponent(operationId)}`
  );

  const operation = operationEntity(
    data?.operation,
    'The API returned an unexpected bulk operation response.'
  );

  if (!Array.isArray(data?.items)) {
    throw unexpected('The API returned an unexpected bulk operation response.');
  }

  return {
    operation,
    items: data.items
      .filter((entry) => entry && typeof entry === 'object')
      .map((entry) => normalizeIds(entry)),
  };
}

export async function createAdminBulkOperation(session, input = {}) {
  const validation = validateBulkOperationCreateInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, BULK_OPERATIONS_API, {
    method: 'POST',
    body: validation.value,
    headers: { 'Idempotency-Key': randomUUID() },
  });

  if (data?.preview && typeof data.preview === 'object') {
    return { preview: normalizeIds(data.preview) };
  }

  if (data?.operation && typeof data.operation === 'object') {
    return {
      operation: operationEntity(
        data.operation,
        'The API returned an unexpected bulk operation response.'
      ),
    };
  }

  throw unexpected(
    'The API returned an unexpected bulk operation create response.'
  );
}

export async function retryAdminBulkOperation(session, operationId, input = {}) {
  if (!isObjectId(operationId)) throw invalidOperationId();

  const validation = validateBulkOperationActionInput(input);
  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${BULK_OPERATIONS_API}/${encodeURIComponent(operationId)}/retry`,
    {
      method: 'POST',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return {
    operation: operationEntity(
      data?.operation,
      'The API returned an unexpected bulk operation retry response.'
    ),
    retriedItems: Math.max(0, Number(data?.retriedItems) || 0),
  };
}

export async function cancelAdminBulkOperation(
  session,
  operationId,
  input = {}
) {
  if (!isObjectId(operationId)) throw invalidOperationId();

  const validation = validateBulkOperationActionInput(input);
  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${BULK_OPERATIONS_API}/${encodeURIComponent(operationId)}/cancel`,
    {
      method: 'POST',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return {
    operation: operationEntity(
      data?.operation,
      'The API returned an unexpected bulk operation cancel response.'
    ),
  };
}
