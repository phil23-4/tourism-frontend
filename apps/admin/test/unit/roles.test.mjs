import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizePermissionCatalogue,
  permissionKeys,
  permissionLabel,
  roleErrorMessage,
  roleToForm,
  validateRoleForm,
} from '../../lib/roles.js';

const CATALOGUE_RESPONSE = {
  groups: [
    {
      key: 'access',
      label: 'Access and security',
      permissions: [
        { key: 'roles.read', label: 'View roles and permissions', risk: 'medium' },
        { key: 'roles.manage', label: 'Create and change roles', risk: 'high' },
      ],
    },
    {
      key: 'finance',
      label: 'Finance',
      permissions: [
        { key: 'invoices.read', label: 'View invoices', risk: 'low' },
      ],
    },
  ],
};

const ROLES = [
  { key: 'admin', name: 'Administrator', isSystem: true },
  { key: 'support', name: 'Support agent', isSystem: false },
];

test('normalizePermissionCatalogue keeps groups and flattens permissions', () => {
  const catalogue = normalizePermissionCatalogue(CATALOGUE_RESPONSE);
  assert.equal(catalogue.groups.length, 2);
  assert.equal(catalogue.permissions.length, 3);
  assert.equal(catalogue.permissions[0].group, 'access');
  assert.equal(catalogue.permissions[0].groupLabel, 'Access and security');
  assert.equal(permissionLabel('invoices.read', catalogue), 'View invoices');
  assert.equal(permissionLabel('legacy.right', catalogue), 'legacy.right');
  assert.deepEqual([...permissionKeys(catalogue)].sort(), [
    'invoices.read',
    'roles.manage',
    'roles.read',
  ]);

  const empty = normalizePermissionCatalogue({});
  assert.deepEqual(empty, { groups: [], permissions: [] });
});

test('role form validation handles create and update modes', () => {
  const catalogue = normalizePermissionCatalogue(CATALOGUE_RESPONSE);

  const created = validateRoleForm(
    {
      key: 'editor',
      name: 'Support agent',
      description: ' Handles tickets ',
      permissions: ['roles.read'],
    },
    { mode: 'create', roles: ROLES, permissions: catalogue }
  );
  assert.equal(created.valid, true);
  assert.deepEqual(created.value, {
    key: 'editor',
    name: 'Support agent',
    description: 'Handles tickets',
    permissions: ['roles.read'],
  });

  assert.ok(
    validateRoleForm(
      { key: 'support', name: 'Duplicate' },
      { mode: 'create', roles: ROLES, permissions: catalogue }
    ).errors.key
  );
  assert.ok(
    validateRoleForm(
      { key: 'permissions', name: 'Reserved' },
      { mode: 'create', permissions: catalogue }
    ).errors.key
  );
  assert.ok(
    validateRoleForm(
      { key: 'Bad Key', name: 'Bad key' },
      { mode: 'create', permissions: catalogue }
    ).errors.key
  );
  assert.ok(
    validateRoleForm(
      { key: 'support', name: '' },
      { mode: 'create', permissions: catalogue }
    ).errors.name
  );
  assert.ok(
    validateRoleForm(
      { key: 'support', name: 'Support', permissions: ['not.real'] },
      { mode: 'create', permissions: catalogue }
    ).errors.permissions
  );

  const updated = validateRoleForm(
    { name: 'Support lead', description: '', permissions: ['roles.read', 'roles.read'] },
    { mode: 'update', permissions: catalogue }
  );
  assert.equal(updated.valid, true);
  assert.equal(updated.value.key, undefined);
  assert.equal(updated.value.description, null);
  assert.deepEqual(updated.value.permissions, ['roles.read']);
});

test('role helpers map API business errors and convert roles to forms', () => {
  assert.match(
    roleErrorMessage('ROLE_PERMISSION_ESCALATION', 'fallback'),
    /cannot grant/
  );
  assert.match(roleErrorMessage('SYSTEM_ROLE_IMMUTABLE', 'fallback'), /read-only/);
  assert.match(roleErrorMessage('ROLE_IN_USE', 'fallback'), /assigned/);
  assert.equal(roleErrorMessage('UNKNOWN', 'fallback'), 'fallback');

  assert.deepEqual(
    roleToForm({
      key: 'support',
      name: 'Support agent',
      description: 'Handles tickets',
      permissions: ['roles.read'],
    }),
    {
      key: 'support',
      name: 'Support agent',
      description: 'Handles tickets',
      permissions: ['roles.read'],
    }
  );
});
