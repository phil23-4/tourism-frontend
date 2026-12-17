// Server-side recovery and audit operations for the admin BFF routes.

import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  isObjectId,
  validateAuditListQuery,
  validateDeletedListQuery,
  validateDeletedResourceParams,
  validateRestoreRequestCreateInput,
  validateRestoreRequestDecisionInput,
  validateRestoreRequestListQuery,
} from './recovery.js';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

export function normalizeIds(value) {
  if (Array.isArray(value)) return value.map(normalizeIds);
  if (!value || typeof value !== 'object') return value;

  const result = {};

  for (const [key, child] of Object.entries(value)) {
    if (key === '__v') continue;

    if (key === '_id') {
      if (result.id === undefined) result.id = String(child);
      continue;
    }

    result[key] = normalizeIds(child);
  }

  return result;
}

function paged(pageData, fallback, key) {
  if (!pageData || !Array.isArray(pageData.results)) {
    throw new AdminBffError(
      'The API returned an unexpected recovery list response.',
      502
    );
  }

  return {
    [key]: pageData.results.map(normalizeIds),
    page: Number(pageData.page) || fallback.page,
    limit: Number(pageData.limit) || fallback.limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

function entity(data, key) {
  const value = data?.[key];

  if (!value || typeof value !== 'object') {
    throw new AdminBffError(
      'The API returned an unexpected recovery response.',
      502
    );
  }

  return normalizeIds(value);
}

export async function enrichAuditActors(session, events) {
  const actorIds = new Set();

  for (const event of events) {
    if (typeof event?.actorId === 'string' && isObjectId(event.actorId)) {
      actorIds.add(event.actorId);
    }
  }

  if (actorIds.size === 0) return events;

  const actors = new Map();

  await Promise.all(
    [...actorIds].map(async (id) => {
      try {
        const data = await callAdminApi(session, `/v1/users/${id}`);
        if (data?.user) {
          actors.set(id, {
            id: data.user.id,
            username: data.user.username,
            email: data.user.email,
            role: data.user.role,
          });
        }
      } catch (error) {
        if (error?.status === 401) throw error;
      }
    })
  );

  return events.map((event) => {
    const actor = actors.get(event.actorId);
    return actor ? { ...event, actor } : event;
  });
}

export async function listAdminRestoreRequests(session, input = {}) {
  const validation = validateRestoreRequestListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { status, resourceType } = validation.value;
  const params = new URLSearchParams();

  if (status) params.set('status', status);
  if (resourceType) params.set('resourceType', resourceType);

  const suffix = params.toString() ? `?${params.toString()}` : '';
  const data = await callAdminApi(
    session,
    `/v1/restore-requests${suffix}`
  );

  if (!Array.isArray(data?.requests)) {
    throw new AdminBffError(
      'The API returned an unexpected restore request response.',
      502
    );
  }

  return { requests: data.requests.map(normalizeIds) };
}

export async function createAdminRestoreRequest(session, input = {}) {
  const validation = validateRestoreRequestCreateInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, '/v1/restore-requests', {
    method: 'POST',
    body: validation.value,
  });

  return entity(data, 'request');
}

export async function decideAdminRestoreRequest(
  session,
  requestId,
  input = {}
) {
  if (!isObjectId(requestId)) {
    throw new AdminBffError('Invalid restore request id', 400);
  }

  const validation = validateRestoreRequestDecisionInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `/v1/restore-requests/${requestId}`,
    {
      method: 'PATCH',
      body: validation.value,
    }
  );

  return entity(data, 'request');
}

export async function cancelAdminRestoreRequest(session, requestId) {
  if (!isObjectId(requestId)) {
    throw new AdminBffError('Invalid restore request id', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/restore-requests/${requestId}`,
    { method: 'DELETE' }
  );

  return entity(data, 'request');
}

export async function listAdminDeletedResources(session, input = {}) {
  const validation = validateDeletedListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { resourceType, page, limit } = validation.value;
  const params = new URLSearchParams({
    resourceType,
    page: String(page),
    limit: String(limit),
  });
  const data = await callAdminApi(
    session,
    `/v1/restore-requests/deleted?${params.toString()}`
  );

  return paged(
    data?.resources,
    { page, limit },
    'resources'
  );
}

export async function getAdminDeletedResource(
  session,
  resourceType,
  id
) {
  const validation = validateDeletedResourceParams(resourceType, id);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `/v1/restore-requests/deleted/${validation.value.resourceType}/${validation.value.id}`
  );
  return entity(data, 'resource');
}

export async function purgeAdminDeletedResource(
  session,
  resourceType,
  id
) {
  const validation = validateDeletedResourceParams(resourceType, id);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `/v1/restore-requests/purge/${validation.value.resourceType}/${validation.value.id}`,
    { method: 'DELETE' }
  );

  if (!data || typeof data !== 'object') {
    throw new AdminBffError(
      'The API returned an unexpected purge response.',
      502
    );
  }

  return {
    purgedCount: Math.max(0, Number(data.purgedCount) || 0),
    anonymized: data.anonymized === true,
  };
}

export async function listAdminAuditEvents(session, input = {}) {
  const validation = validateAuditListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const {
    action,
    resourceType,
    resourceId,
    batchId,
    page,
    limit,
  } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (action) params.set('action', action);
  if (resourceType) params.set('resourceType', resourceType);
  if (resourceId) params.set('resourceId', resourceId);
  if (batchId) params.set('batchId', batchId);

  const data = await callAdminApi(
    session,
    `/v1/audit-events?${params.toString()}`
  );
  const result = paged(
    data?.auditEvents,
    { page, limit },
    'events'
  );
  result.events = await enrichAuditActors(session, result.events);
  return result;
}
