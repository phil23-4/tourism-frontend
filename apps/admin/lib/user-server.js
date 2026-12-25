// Server-side people administration operations for the admin BFF routes.

import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  normalizePermissionCatalogue,
  validateRoleForm,
} from './roles.js';
import {
  isObjectId,
  isRoleKey,
  normalizeRoles,
  userDisplayName,
  userPhotoUrl,
  validateUserCreate,
  validateUserDeleteReason,
  validateUserEmailChange,
  validateUserListQuery,
  validateUserRoleUpdate,
  validateUserUpdate,
} from './users.js';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function userFromResponse(data) {
  const user = data?.user || data;

  if (!user || typeof user !== 'object' || !(user.id || user._id)) {
    throw new AdminBffError(
      'The API returned an unexpected user response.',
      502
    );
  }

  return user;
}

// Custom roles are managed through the roles API; every role picker and role
// validation reads the live catalogue instead of the old four-value list.
export async function listAdminRoles(session) {
  const data = await callAdminApi(session, '/v1/admin/roles');

  if (!Array.isArray(data?.roles)) {
    throw new AdminBffError(
      'The API returned an unexpected role list response.',
      502
    );
  }

  return normalizeRoles(data.roles);
}

export async function listAdminPermissionCatalogue(session) {
  const data = await callAdminApi(session, '/v1/admin/roles/permissions');

  if (!Array.isArray(data?.groups)) {
    throw new AdminBffError(
      'The API returned an unexpected permission catalogue response.',
      502
    );
  }

  return normalizePermissionCatalogue(data);
}

function roleFromResponse(data) {
  const role = data?.role;

  if (!role || typeof role !== 'object' || !role.key) {
    throw new AdminBffError(
      'The API returned an unexpected role response.',
      502
    );
  }

  return normalizeRoles([role])[0] || role;
}

export async function getAdminRole(session, roleKey) {
  if (!isRoleKey(roleKey)) {
    throw new AdminBffError('Invalid role key', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/admin/roles/${encodeURIComponent(roleKey)}`
  );
  return roleFromResponse(data);
}

export async function createAdminRole(session, input = {}) {
  const catalogue = await listAdminPermissionCatalogue(session);
  const validation = validateRoleForm(input, {
    mode: 'create',
    permissions: catalogue,
  });

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, '/v1/admin/roles', {
    method: 'POST',
    body: validation.value,
  });
  return roleFromResponse(data);
}

export async function updateAdminRole(session, roleKey, input = {}) {
  if (!isRoleKey(roleKey)) {
    throw new AdminBffError('Invalid role key', 400);
  }

  const catalogue = await listAdminPermissionCatalogue(session);
  const validation = validateRoleForm(input, {
    mode: 'update',
    permissions: catalogue,
  });

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `/v1/admin/roles/${encodeURIComponent(roleKey)}`,
    { method: 'PATCH', body: validation.value }
  );
  return roleFromResponse(data);
}

export async function deleteAdminRole(session, roleKey) {
  if (!isRoleKey(roleKey)) {
    throw new AdminBffError('Invalid role key', 400);
  }

  await callAdminApi(
    session,
    `/v1/admin/roles/${encodeURIComponent(roleKey)}`,
    { method: 'DELETE' }
  );
  return { deleted: true };
}

export async function listAdminUsers(session, input = {}) {
  const validation = validateUserListQuery(input);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const { username, role, sortBy, page, limit } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
  });

  if (username) params.set('username', username);
  if (role) params.set('role', role);

  const data = await callAdminApi(
    session,
    `/v1/users?${params.toString()}`
  );
  const pageData = data?.users;

  if (!pageData || !Array.isArray(pageData.results)) {
    throw new AdminBffError(
      'The API returned an unexpected user list response.',
      502
    );
  }

  return {
    users: pageData.results,
    page: Number(pageData.page) || page,
    limit: Number(pageData.limit) || limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

async function loadUsersByRole(session, role) {
  const users = [];
  let page = 1;
  let totalPages = 1;
  let guard = 0;

  do {
    const params = new URLSearchParams({
      role,
      page: String(page),
      limit: '100',
      sortBy: 'username:asc',
    });
    const data = await callAdminApi(
      session,
      `/v1/users?${params.toString()}`
    );
    const pageData = data?.users;

    if (!pageData || !Array.isArray(pageData.results)) {
      throw new AdminBffError(
        'The API returned an unexpected guide list response.',
        502
      );
    }

    users.push(...pageData.results);
    totalPages = Math.max(0, Number(pageData.totalPages) || 0);
    page += 1;
    guard += 1;
  } while (page <= totalPages && guard < 20);

  return users;
}

// Guide and lead-guide options for content assignment pickers.
export async function listAdminGuideOptions(session) {
  const [guides, leadGuides] = await Promise.all([
    loadUsersByRole(session, 'guide'),
    loadUsersByRole(session, 'leadGuide'),
  ]);
  const options = new Map();

  for (const user of [...guides, ...leadGuides]) {
    if (!user?.id) continue;

    options.set(user.id, {
      id: user.id,
      username: user.username || '',
      email: user.email || '',
      role: user.role || 'guide',
      name: userDisplayName(user),
      photo: userPhotoUrl(user) || null,
    });
  }

  return {
    guides: [...options.values()].sort((a, b) =>
      a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
    ),
  };
}

export async function getAdminUser(session, userId) {
  if (!isObjectId(userId)) {
    throw new AdminBffError('Invalid user id', 400);
  }

  const data = await callAdminApi(session, `/v1/users/${userId}`);
  return userFromResponse(data);
}

export async function createAdminUser(session, input = {}) {
  const roles = await listAdminRoles(session);
  const validation = validateUserCreate(input, roles);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const data = await callAdminApi(session, '/v1/users', {
    method: 'POST',
    body: validation.value,
  });

  return userFromResponse(data);
}

export async function updateAdminUser(session, userId, input = {}) {
  if (!isObjectId(userId)) {
    throw new AdminBffError('Invalid user id', 400);
  }

  const validation = validateUserUpdate(input);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const data = await callAdminApi(session, `/v1/users/${userId}`, {
    method: 'PATCH',
    body: validation.value,
  });

  return userFromResponse(data);
}

export async function requestAdminUserEmailChange(
  session,
  userId,
  input = {}
) {
  if (!isObjectId(userId)) {
    throw new AdminBffError('Invalid user id', 400);
  }

  const validation = validateUserEmailChange(input);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const data = await callAdminApi(
    session,
    `/v1/users/${userId}/email-change`,
    { method: 'POST', body: validation.value }
  );

  return {
    pendingEmail:
      typeof data?.pendingEmail === 'string' ? data.pendingEmail : null,
    requestedAt: data?.requestedAt || null,
    expiresAt: data?.expiresAt || null,
  };
}

export async function updateAdminUserRole(session, userId, input = {}) {
  if (!isObjectId(userId)) {
    throw new AdminBffError('Invalid user id', 400);
  }

  const roles = await listAdminRoles(session);
  const validation = validateUserRoleUpdate(input, roles);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const data = await callAdminApi(session, `/v1/users/${userId}/role`, {
    method: 'PATCH',
    body: validation.value,
  });

  return userFromResponse(data);
}

export async function requestAdminUserPasswordReset(session, userId) {
  if (!isObjectId(userId)) {
    throw new AdminBffError('Invalid user id', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/users/${userId}/reset-password`,
    { method: 'POST' }
  );

  return {
    message: data?.message || 'Password reset email sent',
  };
}

export async function listAdminUserSessions(session, userId) {
  if (!isObjectId(userId)) {
    throw new AdminBffError('Invalid user id', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/users/${userId}/sessions`
  );

  if (!Array.isArray(data?.sessions)) {
    throw new AdminBffError(
      'The API returned an unexpected session response.',
      502
    );
  }

  return data.sessions;
}

export async function revokeAdminUserSession(session, userId, sessionId) {
  if (!isObjectId(userId) || !isObjectId(sessionId)) {
    throw new AdminBffError('Invalid user or session id', 400);
  }

  await callAdminApi(
    session,
    `/v1/users/${userId}/sessions/${sessionId}`,
    { method: 'DELETE' }
  );

  return { revoked: 1 };
}

export async function revokeAdminUserSessions(session, userId) {
  if (!isObjectId(userId)) {
    throw new AdminBffError('Invalid user id', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/users/${userId}/sessions`,
    { method: 'DELETE' }
  );

  return { revoked: Math.max(0, Number(data?.revoked) || 0) };
}

export async function deleteAdminUser(session, userId, input = {}) {
  if (!isObjectId(userId)) {
    throw new AdminBffError('Invalid user id', 400);
  }

  const validation = validateUserDeleteReason(input?.reason);

  if (!validation.valid) {
    throw new AdminBffError(validation.message, 400);
  }

  await callAdminApi(session, `/v1/users/${userId}`, {
    method: 'DELETE',
    body: {
      reason: validation.value || 'Deleted by an administrator',
    },
  });

  return { message: 'The person has been deleted.' };
}
