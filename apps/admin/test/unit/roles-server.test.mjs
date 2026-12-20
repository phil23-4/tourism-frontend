import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  createAdminRole,
  deleteAdminRole,
  getAdminRole,
  listAdminPermissionCatalogue,
  updateAdminRole,
} from '../../lib/user-server.js';

const CATALOGUE = {
  groups: [
    {
      key: 'access',
      label: 'Access and security',
      permissions: [
        { key: 'roles.read', label: 'View roles and permissions', risk: 'medium' },
        { key: 'roles.manage', label: 'Create and change roles', risk: 'high' },
      ],
    },
  ],
};

const CUSTOM_ROLE = {
  id: 'role-1',
  key: 'support',
  name: 'Support agent',
  description: 'Handles support tickets',
  permissions: ['roles.read'],
  isSystem: false,
  userCount: 2,
  version: 1,
};

function createSession(handler) {
  const calls = [];

  return {
    calls,
    async request(path, options) {
      calls.push({ path, options });
      return handler(path, options);
    },
  };
}

function json(data) {
  return { ok: true, data };
}

test('listAdminPermissionCatalogue normalizes grouped permissions', async () => {
  const session = createSession((path) => {
    assert.equal(path, '/v1/admin/roles/permissions');
    return json(CATALOGUE);
  });

  const catalogue = await listAdminPermissionCatalogue(session);
  assert.equal(catalogue.groups.length, 1);
  assert.equal(catalogue.permissions.length, 2);
  assert.equal(catalogue.permissions[0].group, 'access');

  const malformed = createSession(() => json({ groups: null }));
  await assert.rejects(
    () => listAdminPermissionCatalogue(malformed),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('createAdminRole validates against the catalogue and posts the role', async () => {
  const session = createSession((path, options) => {
    if (path === '/v1/admin/roles/permissions') return json(CATALOGUE);
    assert.equal(path, '/v1/admin/roles');
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, {
      key: 'support',
      name: 'Support agent',
      description: 'Handles support tickets',
      permissions: ['roles.read'],
    });
    return json({ role: CUSTOM_ROLE });
  });

  const role = await createAdminRole(session, {
    key: ' support ',
    name: ' Support agent ',
    description: ' Handles support tickets ',
    permissions: ['roles.read'],
  });
  assert.equal(role.key, 'support');
  assert.deepEqual(role.permissions, ['roles.read']);

  const invalid = createSession((path) => {
    if (path === '/v1/admin/roles/permissions') return json(CATALOGUE);
    throw new Error(`Unexpected request: ${path}`);
  });
  await assert.rejects(
    () =>
      createAdminRole(invalid, {
        key: 'support',
        name: 'Support',
        permissions: ['not.real'],
      }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 1);
});

test('updateAdminRole validates and patches the role', async () => {
  const session = createSession((path, options) => {
    if (path === '/v1/admin/roles/permissions') return json(CATALOGUE);
    assert.equal(path, '/v1/admin/roles/support');
    assert.equal(options.method, 'PATCH');
    assert.deepEqual(options.body, {
      name: 'Support lead',
      description: null,
      permissions: ['roles.read', 'roles.manage'],
    });
    return json({
      role: { ...CUSTOM_ROLE, name: 'Support lead', permissions: options.body.permissions },
    });
  });

  const role = await updateAdminRole(session, 'support', {
    name: 'Support lead',
    description: '',
    permissions: ['roles.read', 'roles.manage'],
  });
  assert.equal(role.name, 'Support lead');
  assert.deepEqual(role.permissions, ['roles.read', 'roles.manage']);

  const invalidKey = createSession(() => json({}));
  await assert.rejects(
    () => updateAdminRole(invalidKey, 'Bad Key', { name: 'Bad' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalidKey.calls.length, 0);
});

test('deleteAdminRole and getAdminRole call the role endpoints', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, '/v1/admin/roles/support');
    if (options.method === 'DELETE') return json(null);
    assert.equal(path, '/v1/admin/roles/support');
    return json({ role: CUSTOM_ROLE });
  });

  assert.deepEqual(await deleteAdminRole(session, 'support'), { deleted: true });
  const role = await getAdminRole(session, 'support');
  assert.equal(role.key, 'support');

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => deleteAdminRole(invalid, 'Bad Key'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);
});
