import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  USER_COOKIE,
  buildClearCookies,
  buildSessionCookies,
  parseCookieHeader,
  readSession,
  toPublicUser,
} from '../../lib/session.js';
import { isSameOriginRequest } from '../../lib/request.js';

const originalNodeEnv = process.env.NODE_ENV;

function findCookie(cookies, name) {
  return cookies.find((cookie) => cookie.startsWith(`${name}=`));
}

function cookieValue(cookie) {
  return decodeURIComponent(cookie.split(';')[0].split('=').slice(1).join('='));
}

test('session cookies are HttpOnly, SameSite and correctly scoped', () => {
  process.env.NODE_ENV = 'production';

  const user = { id: 'u1', username: 'tendai', email: 't@example.com', role: 'user', password: 'x' };
  const cookies = buildSessionCookies({
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    user,
  });

  const access = findCookie(cookies, ACCESS_COOKIE);
  const refresh = findCookie(cookies, REFRESH_COOKIE);
  const profile = findCookie(cookies, USER_COOKIE);

  assert.match(access, /HttpOnly/);
  assert.match(access, /Secure/);
  assert.match(access, /Max-Age=1800/);
  assert.match(access, /SameSite=Lax/);
  assert.match(refresh, /HttpOnly/);
  assert.match(refresh, /Max-Age=2592000/);
  assert.doesNotMatch(profile, /HttpOnly/);
  assert.match(profile, /Secure/);
  assert.equal(cookieValue(access), 'access-token');
  assert.equal(cookieValue(refresh), 'refresh-token');
  assert.deepEqual(JSON.parse(cookieValue(profile)), {
    id: 'u1',
    username: 'tendai',
    email: 't@example.com',
    role: 'user',
  });

  process.env.NODE_ENV = originalNodeEnv;
});

test('session cookies omit Secure outside production', () => {
  process.env.NODE_ENV = 'development';
  const cookies = buildSessionCookies({ accessToken: 'a', refreshToken: 'r' });

  assert.doesNotMatch(findCookie(cookies, ACCESS_COOKIE), /Secure/);
  assert.equal(findCookie(cookies, USER_COOKIE), undefined);
});

test('clear cookies expire all three names', () => {
  const cookies = buildClearCookies();

  assert.equal(cookies.length, 3);
  for (const cookie of cookies) {
    assert.match(cookie, /Max-Age=0/);
  }
});

test('parseCookieHeader decodes values and ignores malformed parts', () => {
  const jar = parseCookieHeader('jwt=a%20b; refresh=r; broken; user=%7B%22id%22%3A1%7D');

  assert.equal(jar.jwt, 'a b');
  assert.equal(jar.refresh, 'r');
  assert.equal(jar.user, '{"id":1}');
  assert.equal(jar.broken, undefined);
});

test('readSession returns tokens and a sanitised user', () => {
  const header = [
    'jwt=access',
    'refresh=refresh',
    `user=${encodeURIComponent(JSON.stringify({ id: 'u1', username: 't', email: 'e', role: 'user', token: 'leak' }))}`,
  ].join('; ');

  const session = readSession({ headers: { cookie: header } });

  assert.equal(session.accessToken, 'access');
  assert.equal(session.refreshToken, 'refresh');
  assert.deepEqual(session.user, { id: 'u1', username: 't', email: 'e', role: 'user' });
});

test('readSession tolerates a corrupt user cookie', () => {
  const session = readSession({ headers: { cookie: 'user=%7Bnot-json' } });
  assert.equal(session.user, null);
});

test('toPublicUser only keeps display fields', () => {
  assert.deepEqual(toPublicUser({ id: 1, username: 'a', email: 'b', role: 'admin', password: 'x' }), {
    id: 1,
    username: 'a',
    email: 'b',
    role: 'admin',
  });
  assert.equal(toPublicUser(null), null);
});

test('isSameOriginRequest accepts same-origin and server requests', () => {
  assert.equal(isSameOriginRequest({ headers: {} }), true);
  assert.equal(
    isSameOriginRequest({ headers: { origin: 'https://app.test', host: 'app.test' } }),
    true
  );
  assert.equal(
    isSameOriginRequest({
      headers: { origin: 'https://app.test', 'x-forwarded-host': 'app.test' },
    }),
    true
  );
});

test('isSameOriginRequest rejects cross-origin and invalid origins', () => {
  assert.equal(
    isSameOriginRequest({ headers: { origin: 'https://evil.test', host: 'app.test' } }),
    false
  );
  assert.equal(isSameOriginRequest({ headers: { origin: 'not a url', host: 'app.test' } }), false);

  process.env.NODE_ENV = 'production';
  assert.equal(
    isSameOriginRequest({
      headers: {
        origin: 'http://app.test',
        host: 'app.test',
        'x-forwarded-proto': 'https',
      },
    }),
    false
  );
  process.env.NODE_ENV = originalNodeEnv;
});

test.after(() => {
  process.env.NODE_ENV = originalNodeEnv;
});
