import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildAdminSessionCookies,
  buildClearAdminCookies,
  hasAdminSession,
  parseCookieHeader,
  readAdminSession,
  toAdminUser,
} from '../../lib/admin-session.js';

const ADMIN = {
  id: 'u1',
  username: 'admin',
  email: 'admin@example.com',
  role: 'admin',
};

function cookieHeader(session) {
  return buildAdminSessionCookies(session)
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}

test('toAdminUser only accepts the admin role', () => {
  assert.equal(toAdminUser({ ...ADMIN, role: 'traveller' }), null);
  assert.equal(toAdminUser({ ...ADMIN, role: 'support' }), null);
  assert.equal(toAdminUser(null), null);
  assert.deepEqual(toAdminUser(ADMIN), ADMIN);
});

test('toAdminUser carries the MFA enrollment navigation hint', () => {
  const user = toAdminUser({ ...ADMIN, mfaEnrollmentRequired: true });

  assert.equal(user.mfaEnrollmentRequired, true);
  assert.deepEqual(toAdminUser({ ...ADMIN, mfaEnrollmentRequired: false }), ADMIN);
});

test('admin session cookies use admin-prefixed, strict, HttpOnly names', () => {
  const cookies = buildAdminSessionCookies({
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    user: ADMIN,
  });

  assert.equal(cookies.length, 3);
  assert.match(cookies[0], /^admin_jwt=access-token; Path=\/; Max-Age=\d+; SameSite=Strict; HttpOnly$/);
  assert.match(cookies[1], /^admin_refresh=refresh-token; Path=\/; Max-Age=\d+; SameSite=Strict; HttpOnly$/);
  assert.match(cookies[2], /^admin_user=.*; Path=\/; Max-Age=\d+; SameSite=Strict$/);
  assert.ok(!cookies.some((cookie) => /^(jwt|refresh|user)=/.test(cookie)));
});

test('clearing admin cookies expires all three admin cookies', () => {
  const cookies = buildClearAdminCookies();

  assert.equal(cookies.length, 3);

  for (const cookie of cookies) {
    assert.match(cookie, /Max-Age=0/);
  }
});

test('readAdminSession ignores the public user cookie and non-admin roles', () => {
  const userCookie = encodeURIComponent(JSON.stringify(ADMIN));
  const session = readAdminSession({
    headers: {
      cookie: `user=${userCookie}; admin_user=${encodeURIComponent(
        JSON.stringify({ ...ADMIN, role: 'traveller' })
      )}`,
    },
  });

  assert.equal(session.user, null);
  assert.equal(session.accessToken, null);
  assert.equal(hasAdminSession(session), false);
});

test('a valid admin session requires both a user and a token', () => {
  const header = cookieHeader({
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    user: ADMIN,
  });

  const session = readAdminSession({ headers: { cookie: header } });

  assert.equal(session.user.id, 'u1');
  assert.equal(session.user.role, 'admin');
  assert.equal(session.accessToken, 'access-token');
  assert.equal(hasAdminSession(session), true);

  const userOnly = readAdminSession({
    headers: { cookie: `admin_user=${encodeURIComponent(JSON.stringify(ADMIN))}` },
  });

  assert.equal(userOnly.user.role, 'admin');
  assert.equal(hasAdminSession(userOnly), false);
});

test('parseCookieHeader tolerates malformed encoding', () => {
  assert.deepEqual(parseCookieHeader('a=1; broken=%E0%A4%A'), {
    a: '1',
    broken: '%E0%A4%A',
  });
});
