import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  createAdminUser,
  deleteAdminUser,
  getAdminUser,
  listAdminRoles,
  listAdminGuideOptions,
  listAdminUserSessions,
  listAdminUsers,
  requestAdminUserEmailChange,
  requestAdminUserPasswordReset,
  revokeAdminUserSession,
  revokeAdminUserSessions,
  updateAdminUser,
  updateAdminUserRole,
} from '../../lib/user-server.js';

const USER_ID = 'a'.repeat(24);
const SESSION_ID = 'b'.repeat(24);
const GUIDE_ID = 'c'.repeat(24);
const LEAD_GUIDE_ID = 'd'.repeat(24);

const ROLES = [
  { key: 'user', name: 'Traveller', description: 'Traveller account', isSystem: true },
  { key: 'guide', name: 'Guide', description: 'Tour guide', isSystem: true },
  { key: 'leadGuide', name: 'Lead guide', description: 'Guide lead', isSystem: true },
  { key: 'admin', name: 'Administrator', description: 'Admin', isSystem: true },
  { key: 'support', name: 'Support agent', description: 'Support access', isSystem: false },
];

const USER = {
  id: USER_ID,
  username: 'tendai',
  email: 'tendai@example.com',
  role: 'guide',
  isEmailVerified: true,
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

test('listAdminRoles reads the live role catalogue including custom roles', async () => {
  const session = createSession((path) => {
    assert.equal(path, '/v1/admin/roles');
    return json({ roles: ROLES });
  });

  const roles = await listAdminRoles(session);
  assert.equal(roles.length, ROLES.length);
  const support = roles.find((role) => role.key === 'support');
  assert.equal(support.name, 'Support agent');
  assert.equal(support.isSystem, false);

  const malformed = createSession(() => json({ roles: null }));
  await assert.rejects(
    () => listAdminRoles(malformed),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('listAdminUsers forwards filters and returns pagination metadata', async () => {
  const session = createSession((path) => {
    if (path.startsWith('/v1/users?')) {
      return json({
        users: {
          results: [USER],
          page: 2,
          limit: 10,
          totalPages: 4,
          totalResults: 33,
        },
      });
    }
    throw new Error(`Unexpected request: ${path}`);
  });

  const result = await listAdminUsers(session, {
    username: 'tendai',
    role: 'guide',
    sortBy: 'email:desc',
    page: '2',
    limit: '10',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/users');
  assert.equal(url.searchParams.get('username'), 'tendai');
  assert.equal(url.searchParams.get('role'), 'guide');
  assert.equal(url.searchParams.get('sortBy'), 'email:desc');
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');
  assert.equal(result.users.length, 1);
  assert.equal(result.page, 2);
  assert.equal(result.totalPages, 4);
  assert.equal(result.totalResults, 33);
});

test('listAdminUsers rejects invalid queries and unexpected responses', async () => {
  let called = false;
  const invalid = createSession(() => {
    called = true;
    return json({});
  });
  await assert.rejects(
    () => listAdminUsers(invalid, { role: 'Bad Role' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(called, false);

  const malformed = createSession(() => json({ users: null }));
  await assert.rejects(
    () => listAdminUsers(malformed, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('listAdminGuideOptions returns guide and lead guide picker options', async () => {
  const session = createSession((path) => {
    const url = new URL(path, 'http://localhost');

    if (url.pathname !== '/v1/users') {
      throw new Error(`Unexpected request: ${path}`);
    }

    if (url.searchParams.get('role') === 'guide') {
      return json({
        users: {
          results: [
            {
              id: GUIDE_ID,
              username: 'guide-one',
              email: 'guide@example.com',
              role: 'guide',
              profile: {
                personal_info: { firstName: 'Guide', lastName: 'One' },
                photo: { url: 'https://res.cloudinary.com/demo/guide.jpg' },
              },
            },
          ],
          totalPages: 1,
        },
      });
    }

    if (url.searchParams.get('role') === 'leadGuide') {
      return json({
        users: {
          results: [
            {
              id: LEAD_GUIDE_ID,
              username: 'lead-guide',
              email: 'lead@example.com',
              role: 'leadGuide',
              profile: {
                personal_info: { firstName: 'Lead', lastName: 'Guide' },
              },
            },
          ],
          totalPages: 1,
        },
      });
    }

    throw new Error(`Unexpected role: ${url.searchParams.get('role')}`);
  });

  const result = await listAdminGuideOptions(session);

  assert.equal(result.guides.length, 2);
  assert.deepEqual(
    result.guides.map((guide) => guide.id).sort(),
    [GUIDE_ID, LEAD_GUIDE_ID].sort()
  );
  const guide = result.guides.find((entry) => entry.id === GUIDE_ID);
  assert.equal(guide.name, 'Guide One');
  assert.equal(guide.photo, 'https://res.cloudinary.com/demo/guide.jpg');
  assert.equal(guide.role, 'guide');
});

test('getAdminUser validates ids and returns the populated user', async () => {
  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => getAdminUser(invalid, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);

  const session = createSession((path) => {
    assert.equal(path, `/v1/users/${USER_ID}`);
    return json({
      user: {
        ...USER,
        profile: { personal_info: { firstName: 'Tendai', lastName: 'Moyo' } },
      },
    });
  });

  const user = await getAdminUser(session, USER_ID);
  assert.equal(user.username, 'tendai');
  assert.equal(user.profile.personal_info.firstName, 'Tendai');
});

test('createAdminUser validates input and forwards the new account', async () => {
  const session = createSession((path, options) => {
    if (path === '/v1/admin/roles') return json({ roles: ROLES });
    assert.equal(path, '/v1/users');
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, {
      username: 'new-guide',
      email: 'new@example.com',
      password: 'password1',
      role: 'guide',
    });
    return json({
      user: {
        id: GUIDE_ID,
        username: 'new-guide',
        email: 'new@example.com',
        role: 'guide',
      },
    });
  });

  const user = await createAdminUser(session, {
    username: ' new-guide ',
    email: ' NEW@example.com ',
    password: 'password1',
    role: 'guide',
  });
  assert.equal(user.id, GUIDE_ID);

  const invalid = createSession((path) =>
    path === '/v1/admin/roles' ? json({ roles: ROLES }) : json({})
  );
  await assert.rejects(
    () => createAdminUser(invalid, { username: 'ab' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 1);

  const custom = createSession((path, options) => {
    if (path === '/v1/admin/roles') return json({ roles: ROLES });
    assert.equal(path, '/v1/users');
    assert.equal(options.body.role, 'support');
    return json({ user: { ...USER, role: 'support' } });
  });
  const support = await createAdminUser(custom, {
    username: 'support-one',
    email: 'support@example.com',
    password: 'password1',
    role: 'support',
  });
  assert.equal(support.role, 'support');
});

test('updateAdminUser handles the API raw-user response', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/users/${USER_ID}`);
    assert.equal(options.method, 'PATCH');
    assert.deepEqual(options.body, {
      username: 'renamed',
    });
    return json({
      ...USER,
      username: 'renamed',
      email: 'renamed@example.com',
      isEmailVerified: false,
    });
  });

  const updated = await updateAdminUser(session, USER_ID, {
    username: 'renamed',
  });
  assert.equal(updated.username, 'renamed');

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => updateAdminUser(invalid, USER_ID, {}),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);
});

test('requestAdminUserEmailChange validates and posts the verified flow', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/users/${USER_ID}/email-change`);
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, {
      newEmail: 'new@example.com',
      currentPassword: 'admin-password',
      mfaCode: '123456',
    });
    return json({
      pendingEmail: 'new@example.com',
      requestedAt: '2026-12-24T12:00:00.000Z',
      expiresAt: '2026-12-25T12:00:00.000Z',
    });
  });

  const pending = await requestAdminUserEmailChange(session, USER_ID, {
    newEmail: ' NEW@Example.com ',
    currentPassword: 'admin-password',
    mfaCode: ' 123456 ',
  });
  assert.equal(pending.pendingEmail, 'new@example.com');
  assert.equal(pending.expiresAt, '2026-12-25T12:00:00.000Z');

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () =>
      requestAdminUserEmailChange(invalid, USER_ID, {
        newEmail: 'bad',
        currentPassword: '',
      }),
    (error) =>
      error instanceof AdminBffError &&
      error.status === 400 &&
      Boolean(error.errors?.newEmail)
  );
  assert.equal(invalid.calls.length, 0);
});

test('updateAdminUserRole validates the role and forwards it', async () => {
  const session = createSession((path, options) => {
    if (path === '/v1/admin/roles') return json({ roles: ROLES });
    assert.equal(path, `/v1/users/${USER_ID}/role`);
    assert.equal(options.method, 'PATCH');
    assert.deepEqual(options.body, { role: 'leadGuide' });
    return json({ user: { ...USER, role: 'leadGuide' } });
  });

  const updated = await updateAdminUserRole(session, USER_ID, {
    role: 'leadGuide',
  });
  assert.equal(updated.role, 'leadGuide');

  const invalid = createSession((path) =>
    path === '/v1/admin/roles' ? json({ roles: ROLES }) : json({})
  );
  await assert.rejects(
    () => updateAdminUserRole(invalid, USER_ID, { role: 'owner' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 1);

  const custom = createSession((path, options) => {
    if (path === '/v1/admin/roles') return json({ roles: ROLES });
    assert.equal(path, `/v1/users/${USER_ID}/role`);
    assert.deepEqual(options.body, { role: 'support' });
    return json({ user: { ...USER, role: 'support' } });
  });
  const support = await updateAdminUserRole(custom, USER_ID, {
    role: 'support',
  });
  assert.equal(support.role, 'support');
});

test('requestAdminUserPasswordReset posts and returns the message', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/users/${USER_ID}/reset-password`);
    assert.equal(options.method, 'POST');
    return json({ message: 'Password reset email sent' });
  });

  const result = await requestAdminUserPasswordReset(session, USER_ID);
  assert.equal(result.message, 'Password reset email sent');

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => requestAdminUserPasswordReset(invalid, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
});

test('listAdminUserSessions returns sessions and validates the response', async () => {
  const session = createSession((path) => {
    assert.equal(path, `/v1/users/${USER_ID}/sessions`);
    return json({
      sessions: [
        {
          id: SESSION_ID,
          userAgent: 'Mozilla/5.0',
          ipAddress: '203.0.113.10',
        },
      ],
    });
  });

  const sessions = await listAdminUserSessions(session, USER_ID);
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].id, SESSION_ID);

  const malformed = createSession(() => json({ sessions: null }));
  await assert.rejects(
    () => listAdminUserSessions(malformed, USER_ID),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('session revoke helpers call the right endpoints', async () => {
  const one = createSession((path, options) => {
    assert.equal(path, `/v1/users/${USER_ID}/sessions/${SESSION_ID}`);
    assert.equal(options.method, 'DELETE');
    return json(null);
  });
  assert.deepEqual(
    await revokeAdminUserSession(one, USER_ID, SESSION_ID),
    { revoked: 1 }
  );

  const all = createSession((path, options) => {
    assert.equal(path, `/v1/users/${USER_ID}/sessions`);
    assert.equal(options.method, 'DELETE');
    return json({ revoked: 3 });
  });
  assert.deepEqual(await revokeAdminUserSessions(all, USER_ID), {
    revoked: 3,
  });

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => revokeAdminUserSession(invalid, USER_ID, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);
});

test('deleteAdminUser defaults the reason and validates input', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/users/${USER_ID}`);
    assert.equal(options.method, 'DELETE');
    assert.deepEqual(options.body, { reason: 'Deleted by an administrator' });
    return json(null);
  });

  const result = await deleteAdminUser(session, USER_ID, { reason: '' });
  assert.equal(result.message, 'The person has been deleted.');

  const custom = createSession((path, options) => {
    assert.deepEqual(options.body, { reason: 'Duplicate account' });
    return json(null);
  });
  await deleteAdminUser(custom, USER_ID, { reason: '  Duplicate account  ' });

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => deleteAdminUser(invalid, 'nope', {}),
    (error) => error instanceof AdminBffError && error.status === 400
  );

  const longReason = createSession(() => json({}));
  await assert.rejects(
    () => deleteAdminUser(longReason, USER_ID, { reason: 'x'.repeat(501) }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(longReason.calls.length, 0);
});
