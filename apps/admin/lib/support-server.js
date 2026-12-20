// Server-side support ticket operations for the admin BFF routes.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import { hasPermission } from './permissions.js';
import { isObjectId } from './recovery.js';
import {
  SUPPORT_MESSAGE_MAX_PAGE_SIZE,
  SUPPORT_MESSAGE_PAGE_SIZE,
  validateSupportListQuery,
  validateSupportReplyInput,
  validateSupportUpdateInput,
} from './support.js';
import { listAdminRoles } from './user-server.js';
import { userDisplayName } from './users.js';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function unexpected(label) {
  return new AdminBffError(
    `The API returned an unexpected ${label} response.`,
    502
  );
}

function requireSuccess(data, label) {
  if (!isPlainObject(data) || data.status !== 'success') {
    throw unexpected(label);
  }

  return data;
}

// Recursively turn `_id` into `id` (lean rows and populated objects included)
// and drop Mongo's `__v` noise without touching the embedded data itself.
export function normalizeSupportIds(value) {
  if (Array.isArray(value)) return value.map(normalizeSupportIds);
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Date) return value.toISOString();

  const result = {};

  for (const [key, child] of Object.entries(value)) {
    if (key === '__v') continue;

    if (key === '_id') {
      if (result.id === undefined) result.id = String(child);
      continue;
    }

    result[key] = normalizeSupportIds(child);
  }

  return result;
}

export async function listAdminSupportTickets(session, input = {}) {
  const validation = validateSupportListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit, ...filters } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  for (const key of [
    'status',
    'category',
    'priority',
    'source',
    'assignee',
    'user',
    'booking',
    'email',
    'from',
    'to',
  ]) {
    if (filters[key] !== undefined && filters[key] !== '') {
      params.set(key, filters[key]);
    }
  }

  const data = requireSuccess(
    await callAdminApi(
      session,
      `/v1/admin/support-tickets?${params.toString()}`
    ),
    'support ticket list'
  );
  const pageData = data.tickets;

  if (!isPlainObject(pageData) || !Array.isArray(pageData.results)) {
    throw unexpected('support ticket list');
  }

  return {
    tickets: pageData.results.map(normalizeSupportIds),
    page: Number(pageData.page) || page,
    limit: Number(pageData.limit) || limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

function parseMessagePaging({ messagesPage, messagesLimit } = {}) {
  const errors = {};
  const pageRaw = Array.isArray(messagesPage) ? messagesPage[0] : messagesPage;
  const limitRaw = Array.isArray(messagesLimit)
    ? messagesLimit[0]
    : messagesLimit;
  const page =
    pageRaw === undefined || pageRaw === null || pageRaw === ''
      ? 1
      : Number(pageRaw);
  const limit =
    limitRaw === undefined || limitRaw === null || limitRaw === ''
      ? SUPPORT_MESSAGE_PAGE_SIZE
      : Number(limitRaw);

  if (!Number.isInteger(page) || page < 1) {
    errors.messagesPage = 'Choose a valid message page';
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > SUPPORT_MESSAGE_MAX_PAGE_SIZE
  ) {
    errors.messagesLimit = `Choose between 1 and ${SUPPORT_MESSAGE_MAX_PAGE_SIZE} messages per page`;
  }

  return { errors, page, limit };
}

export async function getAdminSupportTicket(
  session,
  ticketId,
  { messagesPage, messagesLimit } = {}
) {
  if (!isObjectId(ticketId)) {
    throw new AdminBffError('Invalid support ticket id', 400);
  }

  const paging = parseMessagePaging({ messagesPage, messagesLimit });

  if (Object.keys(paging.errors).length > 0) {
    throw validationError(paging.errors);
  }

  const params = new URLSearchParams({
    messagesPage: String(paging.page),
    messagesLimit: String(paging.limit),
  });
  const data = requireSuccess(
    await callAdminApi(
      session,
      `/v1/admin/support-tickets/${ticketId}?${params.toString()}`
    ),
    'support ticket'
  );
  const pageData = data.messages;

  if (!isPlainObject(data.ticket)) throw unexpected('support ticket');
  if (!isPlainObject(pageData) || !Array.isArray(pageData.results)) {
    throw unexpected('support ticket');
  }

  return {
    ticket: normalizeSupportIds(data.ticket),
    messages: {
      results: pageData.results.map(normalizeSupportIds),
      page: Number(pageData.page) || paging.page,
      limit: Number(pageData.limit) || paging.limit,
      totalPages: Math.max(0, Number(pageData.totalPages) || 0),
      totalResults: Math.max(0, Number(pageData.totalResults) || 0),
    },
  };
}

export async function replyToAdminSupportTicket(
  session,
  ticketId,
  input = {}
) {
  if (!isObjectId(ticketId)) {
    throw new AdminBffError('Invalid support ticket id', 400);
  }

  const validation = validateSupportReplyInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = requireSuccess(
    await callAdminApi(
      session,
      `/v1/admin/support-tickets/${ticketId}/reply`,
      {
        method: 'POST',
        body: validation.value,
        headers: { 'Idempotency-Key': randomUUID() },
      }
    ),
    'support reply'
  );

  if (!isPlainObject(data.ticket) || !isPlainObject(data.message)) {
    throw unexpected('support reply');
  }

  if (
    data.notification !== null &&
    data.notification !== undefined &&
    !isPlainObject(data.notification)
  ) {
    throw unexpected('support reply');
  }

  return {
    ticket: normalizeSupportIds(data.ticket),
    message: normalizeSupportIds(data.message),
    notification:
      data.notification === undefined || data.notification === null
        ? null
        : normalizeSupportIds(data.notification),
  };
}

export async function updateAdminSupportTicket(
  session,
  ticketId,
  input = {}
) {
  if (!isObjectId(ticketId)) {
    throw new AdminBffError('Invalid support ticket id', 400);
  }

  const validation = validateSupportUpdateInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = requireSuccess(
    await callAdminApi(session, `/v1/admin/support-tickets/${ticketId}`, {
      method: 'PATCH',
      body: validation.value,
    }),
    'support ticket update'
  );

  if (!isPlainObject(data.ticket)) {
    throw unexpected('support ticket update');
  }

  return { ticket: normalizeSupportIds(data.ticket) };
}

// There is no assignee discovery endpoint. Derive eligible people from the
// roles that grant `support.read`, then list the users in each of those roles.
// This is best-effort: a forbidden role/user listing (or any other non-401
// failure) returns the partial list with `unavailable: true` so the workflow
// controls can still offer "Assign to me".
export async function listSupportAssigneeOptions(session, admin = null) {
  const options = new Map();
  let unavailable = false;

  const addUser = (user, fallbackRole) => {
    const normalized = normalizeSupportIds(user);
    const id = normalized?.id ? String(normalized.id) : '';

    if (!id || options.has(id)) return;

    options.set(id, {
      id,
      username: typeof normalized.username === 'string' ? normalized.username : '',
      email: typeof normalized.email === 'string' ? normalized.email : '',
      role:
        (typeof normalized.role === 'string' && normalized.role) ||
        fallbackRole ||
        '',
      name: userDisplayName(normalized),
    });
  };

  let roles = [];

  try {
    roles = await listAdminRoles(session);
  } catch (error) {
    if (error?.status === 401) throw error;
    unavailable = true;
  }

  const eligibleRoles = (Array.isArray(roles) ? roles : []).filter(
    (role) =>
      Array.isArray(role?.permissions) && role.permissions.includes('support.read')
  );

  for (const role of eligibleRoles) {
    let page = 1;
    let totalPages = 1;
    let guard = 0;

    while (page <= totalPages && guard < 20) {
      const params = new URLSearchParams({
        role: role.key,
        limit: '100',
        page: String(page),
        sortBy: 'username:asc',
      });
      let data;

      try {
        data = await callAdminApi(
          session,
          `/v1/users?${params.toString()}`
        );
      } catch (error) {
        if (error?.status === 401) throw error;
        unavailable = true;
        break;
      }

      const pageData = data?.users;

      if (!isPlainObject(pageData) || !Array.isArray(pageData.results)) {
        unavailable = true;
        break;
      }

      for (const user of pageData.results) addUser(user, role.key);

      totalPages = Math.max(0, Number(pageData.totalPages) || 0);
      page += 1;
      guard += 1;
    }
  }

  if (
    admin &&
    typeof admin === 'object' &&
    admin.id &&
    isObjectId(String(admin.id)) &&
    hasPermission(admin, 'support.read') &&
    !options.has(String(admin.id))
  ) {
    options.set(String(admin.id), {
      id: String(admin.id),
      username: typeof admin.username === 'string' ? admin.username : '',
      email: typeof admin.email === 'string' ? admin.email : '',
      role: typeof admin.role === 'string' && admin.role ? admin.role : 'admin',
      name: userDisplayName(admin),
    });
  }

  const assignees = [...options.values()].sort(
    (a, b) =>
      a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) ||
      a.id.localeCompare(b.id)
  );

  return unavailable ? { assignees, unavailable: true } : { assignees };
}
