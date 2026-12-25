import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AdminBffError,
  callAdminApi,
  requireAdminApi,
  sendAdminError,
} from '../../lib/admin-bff.js';
import { buildAdminSessionCookies } from '../../lib/admin-session.js';

const ADMIN = {
  id: 'u-admin',
  username: 'Admin',
  email: 'admin@example.com',
  role: 'admin',
};

function cookieHeader({
  accessToken = 'access-token',
  refreshToken = 'refresh-token',
  user = ADMIN,
} = {}) {
  return buildAdminSessionCookies({ accessToken, refreshToken, user })
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}

function createRes() {
  const headers = new Map();

  return {
    statusCode: 200,
    body: null,
    sent: false,
    setHeader(name, value) {
      headers.set(name.toLowerCase(), value);
    },
    getHeader(name) {
      return headers.get(name.toLowerCase());
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      this.sent = true;
      return this;
    },
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('requireAdminApi verifies the session against /v1/users/me', async (t) => {
  let seen;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = { url: String(url), options };
    return jsonResponse({ status: 'success', user: ADMIN });
  });

  const req = { method: 'GET', headers: { cookie: cookieHeader() } };
  const res = createRes();
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  assert.ok(context);
  assert.equal(context.admin.id, 'u-admin');
  assert.equal(res.sent, false);
  assert.equal(res.getHeader('cache-control'), 'no-store');
  assert.match(seen.url, /\/v1\/users\/me$/);
  assert.equal(seen.options.headers.Authorization, 'Bearer access-token');
});

test('requireAdminApi rejects requests without a session before calling the API', async (t) => {
  let calls = 0;

  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    return jsonResponse({}, 500);
  });

  const req = { method: 'GET', headers: {} };
  const res = createRes();
  const context = await requireAdminApi(req, res);

  assert.equal(context, null);
  assert.equal(calls, 0);
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, 'Please sign in again.');
  assert.match(String(res.getHeader('set-cookie')), /Max-Age=0/);
});

test('requireAdminApi refuses a signed-in non-admin and clears the admin cookies', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    jsonResponse({
      status: 'success',
      user: { ...ADMIN, role: 'user' },
    })
  );

  const req = { method: 'GET', headers: { cookie: cookieHeader() } };
  const res = createRes();
  const context = await requireAdminApi(req, res);

  assert.equal(context, null);
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.errorCode, 'NOT_ADMIN');
  assert.match(String(res.getHeader('set-cookie')), /admin_jwt=;.*Max-Age=0/);
});

test('requireAdminApi rejects cross-origin state changes before verifying the session', async (t) => {
  let calls = 0;

  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    return jsonResponse({ status: 'success', user: ADMIN });
  });

  const req = {
    method: 'POST',
    headers: {
      cookie: cookieHeader(),
      host: 'admin.example.com',
      origin: 'https://evil.example.net',
    },
  };
  const res = createRes();
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  assert.equal(context, null);
  assert.equal(calls, 0);
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.message, 'Cross-origin request refused');
});

test('requireAdminApi rejects methods outside the route allow-list', async (t) => {
  let calls = 0;

  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    return jsonResponse({ status: 'success', user: ADMIN });
  });

  const req = { method: 'DELETE', headers: { cookie: cookieHeader() } };
  const res = createRes();
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  assert.equal(context, null);
  assert.equal(calls, 0);
  assert.equal(res.statusCode, 405);
  assert.equal(res.getHeader('allow'), 'GET');
  assert.equal(res.getHeader('cache-control'), 'no-store');
});

test('requireAdminApi refreshes an expired access token once before resolving the admin', async (t) => {
  const calls = [];

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const target = String(url);
    calls.push({ url: target, options });

    if (target.endsWith('/v1/auth/refresh-tokens')) {
      return jsonResponse({
        access: { token: 'new-access' },
        refresh: { token: 'new-refresh' },
      });
    }

    if (target.endsWith('/v1/users/me')) {
      const attempts = calls.filter((call) => call.url.endsWith('/v1/users/me'));
      if (attempts.length === 1) {
        return jsonResponse(
          { message: 'Token expired', errorCode: 'TOKEN_EXPIRED' },
          401
        );
      }
      return jsonResponse({ status: 'success', user: ADMIN });
    }

    return jsonResponse({}, 404);
  });

  const req = { method: 'GET', headers: { cookie: cookieHeader() } };
  const res = createRes();
  const context = await requireAdminApi(req, res);

  assert.ok(context);
  assert.equal(context.admin.id, 'u-admin');

  const refreshCall = calls.find((call) =>
    call.url.endsWith('/v1/auth/refresh-tokens')
  );
  assert.equal(refreshCall.options.method, 'POST');
  assert.equal(JSON.parse(refreshCall.options.body).refreshToken, 'refresh-token');

  const meCalls = calls.filter((call) => call.url.endsWith('/v1/users/me'));
  assert.equal(meCalls.length, 2);
  assert.equal(meCalls[1].options.headers.Authorization, 'Bearer new-access');
  assert.match(String(res.getHeader('set-cookie')), /admin_jwt=new-access/);
});

test('callAdminApi returns API data and maps a missing session to 401', async () => {
  const session = {
    request: async () => ({ ok: true, data: { bookings: { results: [] } } }),
  };

  const data = await callAdminApi(session, '/v1/bookings');
  assert.deepEqual(data, { bookings: { results: [] } });

  const expired = { request: async () => ({ ok: false, unauthorized: true }) };

  await assert.rejects(
    () => callAdminApi(expired, '/v1/bookings'),
    (error) => error instanceof AdminBffError && error.status === 401
  );
});

test('sendAdminError maps statuses without leaking unexpected 5xx details', (t) => {
  t.mock.method(console, 'error', () => {});

  const cases = [
    {
      error: new AdminBffError('Invalid email', 400, 'VALIDATION_ERROR', {
        email: 'Bad',
      }),
      status: 400,
      body: {
        ok: false,
        message: 'Invalid email',
        errorCode: 'VALIDATION_ERROR',
        errors: { email: 'Bad' },
      },
    },
    {
      error: Object.assign(new Error('Booking cannot be confirmed'), {
        status: 409,
        errorCode: 'BOOKING_HOLD_EXPIRED',
      }),
      status: 409,
      body: {
        ok: false,
        message: 'Booking cannot be confirmed',
        errorCode: 'BOOKING_HOLD_EXPIRED',
      },
    },
    {
      error: Object.assign(new Error('secret upstream detail'), { status: 500 }),
      status: 502,
      body: { ok: false, message: 'Safe fallback' },
    },
  ];

  for (const entry of cases) {
    const res = createRes();
    sendAdminError(res, entry.error, 'Safe fallback');
    assert.equal(res.statusCode, entry.status);
    assert.deepEqual(res.body, entry.body);
  }

  const reauthentication = createRes();
  sendAdminError(
    reauthentication,
    Object.assign(new Error('Incorrect password'), {
      status: 401,
      errorCode: 'INVALID_PASSWORD',
    }),
    'Safe fallback'
  );
  assert.equal(reauthentication.statusCode, 400);
  assert.deepEqual(reauthentication.body, {
    ok: false,
    message: 'Incorrect password.',
    errorCode: 'INVALID_PASSWORD',
  });
  assert.equal(reauthentication.getHeader('set-cookie'), undefined);

  const unauthorised = createRes();
  sendAdminError(
    unauthorised,
    Object.assign(new Error('upstream token message'), { status: 401 })
  );
  assert.equal(unauthorised.statusCode, 401);
  assert.deepEqual(unauthorised.body, {
    ok: false,
    message: 'Please sign in again.',
  });
  assert.match(String(unauthorised.getHeader('set-cookie')), /Max-Age=0/);
});
