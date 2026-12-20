// Role and permission management helpers for the admin BFF and roles screen.

import { isRoleKey } from './users.js';

export const ROLE_NAME_MAX_LENGTH = 100;
export const ROLE_DESCRIPTION_MAX_LENGTH = 500;

export const EMPTY_ROLE_FORM = Object.freeze({
  key: '',
  name: '',
  description: '',
  permissions: [],
});

export function normalizePermissionCatalogue(data) {
  const groups = (Array.isArray(data?.groups) ? data.groups : [])
    .map((group) => ({
      key: typeof group?.key === 'string' ? group.key : '',
      label:
        typeof group?.label === 'string' && group.label.trim()
          ? group.label.trim()
          : group?.key || 'Permissions',
      permissions: (Array.isArray(group?.permissions) ? group.permissions : [])
        .filter(
          (permission) =>
            permission &&
            typeof permission === 'object' &&
            typeof permission.key === 'string' &&
            permission.key
        )
        .map((permission) => ({
          key: permission.key,
          label:
            typeof permission.label === 'string' && permission.label.trim()
              ? permission.label.trim()
              : permission.key,
          risk: ['low', 'medium', 'high'].includes(permission.risk)
            ? permission.risk
            : 'low',
        })),
    }))
    .filter((group) => group.key && group.permissions.length);

  const permissions = groups.flatMap((group) =>
    group.permissions.map((permission) => ({
      ...permission,
      group: group.key,
      groupLabel: group.label,
    }))
  );

  return { groups, permissions };
}

export function permissionKeys(catalogue) {
  return new Set(
    (catalogue?.permissions || []).map((permission) => permission.key)
  );
}

export function permissionLabel(key, catalogue) {
  const permission = (catalogue?.permissions || []).find(
    (entry) => entry.key === key
  );
  return permission?.label || key;
}

export function roleToForm(role) {
  return {
    key: role?.key || '',
    name: role?.name || '',
    description: role?.description || '',
    permissions: Array.isArray(role?.permissions)
      ? [...role.permissions]
      : [],
  };
}

export function validateRoleForm(
  input = {},
  { mode = 'create', roles = [], permissions = null } = {}
) {
  const errors = {};
  const source = input && typeof input === 'object' ? input : {};
  const key = typeof source.key === 'string' ? source.key.trim() : '';
  const name = typeof source.name === 'string' ? source.name.trim() : '';
  const description =
    typeof source.description === 'string' ? source.description.trim() : '';
  const rawPermissions = Array.isArray(source.permissions)
    ? source.permissions
    : [];
  const roleKeySet = new Set(
    Array.isArray(roles) ? roles.map((role) => role?.key).filter(Boolean) : []
  );
  const knownPermissions = permissions ? permissionKeys(permissions) : null;

  if (mode === 'create') {
    if (!isRoleKey(key)) {
      errors.key =
        'Use 2–64 lowercase letters, numbers, underscores or hyphens, starting with a letter';
    } else if (key === 'permissions') {
      errors.key = 'That role key is reserved';
    } else if (roleKeySet.has(key)) {
      errors.key = 'A role with that key already exists';
    }
  }

  if (!name) {
    errors.name = 'Enter a role name';
  } else if (name.length > ROLE_NAME_MAX_LENGTH) {
    errors.name = `Role name must be ${ROLE_NAME_MAX_LENGTH} characters or fewer`;
  }

  if (description.length > ROLE_DESCRIPTION_MAX_LENGTH) {
    errors.description = `Description must be ${ROLE_DESCRIPTION_MAX_LENGTH} characters or fewer`;
  }

  if (
    rawPermissions.some(
      (permission) =>
        typeof permission !== 'string' ||
        !permission ||
        (knownPermissions && !knownPermissions.has(permission))
    )
  ) {
    errors.permissions = 'Choose permissions from the catalogue';
  }

  const selectedPermissions = [
    ...new Set(rawPermissions.filter((permission) => typeof permission === 'string')),
  ];
  const value =
    mode === 'create'
      ? {
          key,
          name,
          description: description || null,
          permissions: selectedPermissions,
        }
      : {
          name,
          description: description || null,
          permissions: selectedPermissions,
        };

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: Object.keys(errors).length === 0 ? value : {},
  };
}

export function roleErrorMessage(errorCode, fallback) {
  const messages = {
    SYSTEM_ROLE_IMMUTABLE: 'Built-in roles are read-only and cannot be changed or deleted.',
    ROLE_IN_USE:
      'This role is still assigned to at least one person. Reassign them from People before deleting the role.',
    ROLE_PERMISSION_ESCALATION:
      'You cannot grant or manage permissions you do not hold.',
    LAST_ROLE_MANAGER: 'At least one role manager must remain.',
    ROLE_ALREADY_EXISTS: 'A role with that key already exists.',
    ROLE_KEY_RESERVED: 'That role key is reserved.',
    ROLE_NOT_FOUND: 'That role no longer exists. Reload the role list.',
    PERMISSION_DENIED: 'You do not have permission to manage roles.',
    INVALID_ROLE_PERMISSIONS:
      'Some permissions are not in the catalogue. Choose permissions from the list.',
  };

  return messages[errorCode] || fallback || 'We could not complete that role change.';
}
