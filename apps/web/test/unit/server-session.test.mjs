import test from 'node:test';
import assert from 'node:assert/strict';

import { createServerSession } from '../../lib/server-session.js';
import { buildSessionCookies } from '../../lib/session.js';

process.env.NODE_ENV = 'test';

const USER = {
  id: 'u1',
  username: 'tendai',
  email: 't@example.com',
  role: 'user',
};

function mockRes() {
  return {
    headers: {},
    statusCode: 200,
    body: undefined,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return this.headers[name.toLowerCase()];
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function cookieHeader() {
  return buildSessionCookies({
    accessToken: 'access-1',
    refreshToken: 'refresh-1',
    user: USER,
  })
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}

function makeReq(cookie = cookieHeader()) {
  return { headers: { cookie } };
}

function apiResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('a failed refresh keeps the SESSION_IDLE_TIMEOUT reason', async (t) => {
  const calls = [];

  t.mock.method(globalThis, 'fetch', async (url) => {
    const path = new URL(url).pathname;
    calls.push(path);

    return apiResponse(
      {
        message: 'Session expired due to inactivity',
        errorCode: 'SESSION_IDLE_TIMEOUT',
      },
      401
    );
  });

  const res = mockRes();
  const session = createServerSession(makeReq(), res);
  const result = await session.request('/v1/auth/mfa/status');

  assert.deepEqual(result, {
    ok: false,
    unauthorized: true,
    errorCode: 'SESSION_IDLE_TIMEOUT',
  });
  assert.deepEqual(calls, ['/v1/auth/mfa/status', '/v1/auth/refresh-tokens']);
  assert.ok(
    res.headers['set-cookie'].every((cookie) => cookie.includes('Max-Age=0'))
  );
});

test('a generic rejected refresh returns an unauthorized result without a code', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).endsWith('/v1/auth/refresh-tokens')) {
      return apiResponse({ message: 'Invalid refresh token' }, 401);
    }

    return apiResponse({ message: 'Please authenticate' }, 401);
  });

  const res = mockRes();
  const session = createServerSession(makeReq(), res);
  const result = await session.request('/v1/auth/mfa/status');

  assert.deepEqual(result, { ok: false, unauthorized: true });
  assert.equal('errorCode' in result, false);
});

test('a successful refresh retries and clears the stale reason', async (t) => {
  let attempts = 0;

  t.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).endsWith('/v1/auth/refresh-tokens')) {
      return apiResponse({
        access: { token: 'access-2' },
        refresh: { token: 'refresh-2' },
      });
    }

    attempts += 1;

    if (attempts === 1) {
      return apiResponse(
        { message: 'Please authenticate', errorCode: 'UNAUTHORIZED' },
        401
      );
    }

    return apiResponse({ status: 'success', mfa: { enabled: true } });
  });

  const res = mockRes();
  const session = createServerSession(makeReq(), res);
  const result = await session.request('/v1/auth/mfa/status');

  assert.equal(result.ok, true);
  assert.equal(result.data.mfa.enabled, true);
  assert.equal('errorCode' in result, false);
});

test('a 401 after a successful refresh is returned with its own reason', async (t) => {
  let attempts = 0;

  t.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).endsWith('/v1/auth/refresh-tokens')) {
      return apiResponse({
        access: { token: 'access-2' },
        refresh: { token: 'refresh-2' },
      });
    }

    attempts += 1;

    if (attempts === 1) {
      return apiResponse({ message: 'Please authenticate' }, 401);
    }

    return apiResponse(
      {
        message: 'Session expired due to inactivity',
        errorCode: 'SESSION_IDLE_TIMEOUT',
      },
      401
    );
  });

  const res = mockRes();
  const session = createServerSession(makeReq(), res);
  const result = await session.request('/v1/auth/mfa/status');

  assert.deepEqual(result, {
    ok: false,
    unauthorized: true,
    errorCode: 'SESSION_IDLE_TIMEOUT',
  });
});

test('a request without either token is unauthorized without calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  const res = mockRes();
  const session = createServerSession(makeReq(''), res);
  const result = await session.request('/v1/auth/mfa/status');

  assert.deepEqual(result, { ok: false, unauthorized: true });
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('a refresh 5xx keeps the cookies so the request can be retried', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).endsWith('/v1/auth/refresh-tokens')) {
      return apiResponse({ message: 'Service unavailable' }, 503);
    }

    return apiResponse({ message: 'Please authenticate' }, 401);
  });

  const res = mockRes();
  const session = createServerSession(makeReq(), res);

  await assert.rejects(() =>
    session.request('/v1/auth/mfa/status')
  );
  assert.equal(res.headers['set-cookie'], undefined);
});
