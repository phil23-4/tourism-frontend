import test from 'node:test';
import assert from 'node:assert/strict';

import statusHandler from '../../pages/api/session/mfa/status.js';
import disableHandler from '../../pages/api/session/mfa/disable.js';
import recoveryCodesHandler from '../../pages/api/session/mfa/recovery-codes.js';
import sessionsHandler from '../../pages/api/account/sessions/index.js';
import sessionHandler from '../../pages/api/account/sessions/[sessionId].js';
import { buildSessionCookies } from '../../lib/session.js';

process.env.NODE_ENV = 'test';

const USER = {
  id: 'u1',
  username: 'tendai',
  email: 't@example.com',
  role: 'user',
};

const SESSION_ID = '64b7f0c2a1b2c3d4e5f6a7b8';

let ipCounter = 0;

function nextIp() {
  ipCounter += 1;
  return `10.20.0.${ipCounter}`;
}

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

function makeReq({
  method = 'GET',
  body,
  query,
  cookie,
  ip = nextIp(),
  origin = 'https://app.test',
} = {}) {
  return {
    method,
    body,
    query,
    headers: {
      origin,
      host: 'app.test',
      'x-forwarded-for': ip,
      ...(cookie ? { cookie } : {}),
    },
    socket: {},
  };
}

function apiResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function noContent() {
  return new Response(null, { status: 204 });
}

function cookieHeader(user = USER) {
  return buildSessionCookies({
    accessToken: 'access-1',
    refreshToken: 'refresh-1',
    user,
  })
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}

function userOnlyCookie() {
  return `user=${encodeURIComponent(JSON.stringify(USER))}`;
}

function clearedCookies(res) {
  const cookies = res.headers['set-cookie'] || [];
  return (
    cookies.length > 0 &&
    cookies.every((cookie) => cookie.includes('Max-Age=0'))
  );
}

// ---------------------------------------------------------------------------
// GET /api/session/mfa/status
// ---------------------------------------------------------------------------

test('MFA status returns the normalised status without extra fields', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(String(url), /\/v1\/auth\/mfa\/status$/);
    assert.equal(options.headers.Authorization, 'Bearer access-1');

    return apiResponse({
      status: 'success',
      mfa: {
        enabled: true,
        recoveryCodesRemaining: 7,
        confirmedAt: '2026-12-01T10:00:00.000Z',
        secret: 'do-not-leak',
      },
    });
  });

  const res = mockRes();
  await statusHandler(makeReq({ cookie: cookieHeader() }), res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    ok: true,
    mfa: {
      enabled: true,
      recoveryCodesRemaining: 7,
      confirmedAt: '2026-12-01T10:00:00.000Z',
    },
  });
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('MFA status defaults a missing status to disabled', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({ status: 'success', mfa: { enabled: false } })
  );

  const res = mockRes();
  await statusHandler(makeReq({ cookie: cookieHeader() }), res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.mfa, {
    enabled: false,
    recoveryCodesRemaining: 0,
    confirmedAt: null,
  });
});

test('MFA status is 401 without a session and never calls the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called without tokens');
  });

  const res = mockRes();
  await statusHandler(makeReq({ cookie: userOnlyCookie() }), res);

  assert.equal(res.statusCode, 401);
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.ok(clearedCookies(res));
});

test('MFA status rejects methods other than GET', async () => {
  const res = mockRes();
  await statusHandler(makeReq({ method: 'POST' }), res);

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'GET');
});

test('MFA status propagates SESSION_IDLE_TIMEOUT from a failed refresh', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        message: 'Session expired due to inactivity',
        errorCode: 'SESSION_IDLE_TIMEOUT',
      },
      401
    )
  );

  const res = mockRes();
  await statusHandler(makeReq({ cookie: cookieHeader() }), res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.errorCode, 'SESSION_IDLE_TIMEOUT');
  assert.equal(res.body.message, 'Please sign in again.');
  assert.ok(clearedCookies(res));
  assert.ok(!JSON.stringify(res.body).includes('access-1'));
});

test('MFA status still returns a plain 401 when the session simply expired', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).endsWith('/v1/auth/refresh-tokens')) {
      return apiResponse({ message: 'Invalid refresh token' }, 401);
    }

    return apiResponse({ message: 'Please authenticate' }, 401);
  });

  const res = mockRes();
  await statusHandler(makeReq({ cookie: cookieHeader() }), res);

  assert.equal(res.statusCode, 401);
  assert.equal('errorCode' in res.body, false);
  assert.ok(clearedCookies(res));
});

// ---------------------------------------------------------------------------
// POST /api/session/mfa/disable
// ---------------------------------------------------------------------------

test('MFA disable forwards only password and code and returns the revoked count', async (t) => {
  let requestBody;
  let requestMethod;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(String(url), /\/v1\/auth\/mfa\/disable$/);
    assert.equal(options.headers.Authorization, 'Bearer access-1');
    requestMethod = options.method;
    requestBody = JSON.parse(options.body);

    return apiResponse({
      status: 'success',
      enabled: false,
      method: 'totp',
      revokedSessions: 2,
    });
  });

  const res = mockRes();
  await disableHandler(
    makeReq({
      method: 'POST',
      body: {
        password: 'password1',
        code: ' 123456 ',
        userId: 'somebody-else',
        role: 'admin',
      },
      cookie: cookieHeader(),
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    ok: true,
    enabled: false,
    method: 'totp',
    revokedSessions: 2,
  });
  assert.equal(requestMethod, 'POST');
  assert.deepEqual(requestBody, { password: 'password1', code: '123456' });
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('MFA disable validates the password and code before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for invalid input');
  });

  for (const body of [{}, { password: 'password1' }, { code: '123456' }]) {
    const res = mockRes();
    await disableHandler(
      makeReq({ method: 'POST', body, cookie: cookieHeader() }),
      res
    );

    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /password and an authentication code/i);
  }

  assert.equal(fetchMock.mock.callCount(), 0);
});

test('MFA disable refuses cross-origin requests and other methods', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for a refused request');
  });

  const cross = mockRes();
  await disableHandler(
    makeReq({
      method: 'POST',
      body: { password: 'password1', code: '123456' },
      cookie: cookieHeader(),
      origin: 'https://evil.test',
    }),
    cross
  );

  assert.equal(cross.statusCode, 403);
  assert.equal(fetchMock.mock.callCount(), 0);

  const wrongMethod = mockRes();
  await disableHandler(makeReq({ method: 'GET', cookie: cookieHeader() }), wrongMethod);
  assert.equal(wrongMethod.statusCode, 405);
  assert.equal(wrongMethod.headers.allow, 'POST');
});

test('MFA disable maps MFA_REQUIRED_BY_POLICY to friendly copy', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        message: 'MFA is required by security policy',
        errorCode: 'MFA_REQUIRED_BY_POLICY',
      },
      409
    )
  );

  const res = mockRes();
  await disableHandler(
    makeReq({
      method: 'POST',
      body: { password: 'password1', code: '123456' },
      cookie: cookieHeader(),
    }),
    res
  );

  assert.equal(res.statusCode, 409);
  assert.equal(res.body.errorCode, 'MFA_REQUIRED_BY_POLICY');
  assert.match(res.body.message, /security policy/i);
});

test('MFA disable maps a wrong password without clearing the session', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      { message: 'Incorrect password', errorCode: 'INVALID_PASSWORD' },
      401
    )
  );

  const res = mockRes();
  await disableHandler(
    makeReq({
      method: 'POST',
      body: { password: 'wrong-password', code: '123456' },
      cookie: cookieHeader(),
    }),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.errorCode, 'INVALID_PASSWORD');
  assert.match(res.body.message, /Incorrect password/);
  assert.equal(res.headers['set-cookie'], undefined);
});

test('MFA disable maps a wrong code to MFA_CODE_INVALID', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      { message: 'Invalid authentication code', errorCode: 'MFA_CODE_INVALID' },
      401
    )
  );

  const res = mockRes();
  await disableHandler(
    makeReq({
      method: 'POST',
      body: { password: 'password1', code: '000000' },
      cookie: cookieHeader(),
    }),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.errorCode, 'MFA_CODE_INVALID');
  assert.match(res.body.message, /not correct/);
  assert.equal(res.headers['set-cookie'], undefined);
});

// ---------------------------------------------------------------------------
// POST /api/session/mfa/recovery-codes
// ---------------------------------------------------------------------------

test('recovery-code regeneration returns the new codes and forwards only credentials', async (t) => {
  let requestBody;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(String(url), /\/v1\/auth\/mfa\/recovery-codes$/);
    requestBody = JSON.parse(options.body);

    return apiResponse({
      status: 'success',
      recoveryCodes: ['AAAA-BBBB', 'CCCC-DDDD'],
      extra: 'ignore-me',
    });
  });

  const res = mockRes();
  await recoveryCodesHandler(
    makeReq({
      method: 'POST',
      body: { password: 'password1', code: ' 654321 ', ignored: true },
      cookie: cookieHeader(),
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    ok: true,
    recoveryCodes: ['AAAA-BBBB', 'CCCC-DDDD'],
  });
  assert.deepEqual(requestBody, { password: 'password1', code: '654321' });
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('recovery-code regeneration validates credentials before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for invalid input');
  });

  const res = mockRes();
  await recoveryCodesHandler(
    makeReq({ method: 'POST', body: { password: 'password1' }, cookie: cookieHeader() }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('recovery-code regeneration maps MFA_NOT_ENABLED', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      { message: 'MFA is not enabled', errorCode: 'MFA_NOT_ENABLED' },
      409
    )
  );

  const res = mockRes();
  await recoveryCodesHandler(
    makeReq({
      method: 'POST',
      body: { password: 'password1', code: '123456' },
      cookie: cookieHeader(),
    }),
    res
  );

  assert.equal(res.statusCode, 409);
  assert.equal(res.body.errorCode, 'MFA_NOT_ENABLED');
  assert.match(res.body.message, /not enabled/i);
});

test('recovery-code regeneration refuses cross-origin requests and other methods', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for a refused request');
  });

  const cross = mockRes();
  await recoveryCodesHandler(
    makeReq({
      method: 'POST',
      body: { password: 'password1', code: '123456' },
      cookie: cookieHeader(),
      origin: 'https://evil.test',
    }),
    cross
  );
  assert.equal(cross.statusCode, 403);

  const wrongMethod = mockRes();
  await recoveryCodesHandler(
    makeReq({ method: 'GET', cookie: cookieHeader() }),
    wrongMethod
  );
  assert.equal(wrongMethod.statusCode, 405);
  assert.equal(wrongMethod.headers.allow, 'POST');
  assert.equal(fetchMock.mock.callCount(), 0);
});

// ---------------------------------------------------------------------------
// GET /api/account/sessions
// ---------------------------------------------------------------------------

const SESSIONS = [
  {
    id: SESSION_ID,
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/120.0',
    ipAddress: '203.0.113.7',
    createdAt: '2026-12-01T10:00:00.000Z',
    lastUsedAt: '2026-12-20T09:00:00.000Z',
    expiresAt: '2027-01-01T10:00:00.000Z',
    current: true,
    token: 'never-return-this',
    userId: 'u1',
  },
  {
    id: '64b7f0c2a1b2c3d4e5f6a7b9',
    userAgent: null,
    ipAddress: null,
    createdAt: '2026-11-01T10:00:00.000Z',
    lastUsedAt: null,
    expiresAt: null,
    current: false,
  },
];

test('session list returns only the public session fields', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(String(url), /\/v1\/auth\/sessions$/);
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.Authorization, 'Bearer access-1');

    return apiResponse({ status: 'success', sessions: SESSIONS });
  });

  const res = mockRes();
  await sessionsHandler(makeReq({ cookie: cookieHeader() }), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.sessions.length, 2);
  assert.deepEqual(Object.keys(res.body.sessions[0]).sort(), [
    'createdAt',
    'current',
    'expiresAt',
    'id',
    'ipAddress',
    'lastUsedAt',
    'userAgent',
  ]);
  assert.equal(res.body.sessions[0].token, undefined);
  assert.equal(res.body.sessions[0].userId, undefined);
  assert.equal(res.body.sessions[1].current, false);
  assert.equal(res.body.sessions[1].userAgent, null);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('session list is 401 without a session and never calls the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called without tokens');
  });

  const res = mockRes();
  await sessionsHandler(makeReq({ cookie: userOnlyCookie() }), res);

  assert.equal(res.statusCode, 401);
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.ok(clearedCookies(res));
});

test('session list propagates SESSION_IDLE_TIMEOUT', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        message: 'Session expired due to inactivity',
        errorCode: 'SESSION_IDLE_TIMEOUT',
      },
      401
    )
  );

  const res = mockRes();
  await sessionsHandler(makeReq({ cookie: cookieHeader() }), res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.errorCode, 'SESSION_IDLE_TIMEOUT');
  assert.ok(clearedCookies(res));
});

test('session list rejects unsupported methods', async () => {
  const res = mockRes();
  await sessionsHandler(makeReq({ method: 'POST' }), res);

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'GET, DELETE');
});

// ---------------------------------------------------------------------------
// DELETE /api/account/sessions (all)
// ---------------------------------------------------------------------------

test('DELETE sessions keeps the current session by default', async (t) => {
  let requestedUrl;
  let requestedMethod;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requestedUrl = String(url);
    requestedMethod = options.method;

    return apiResponse({ status: 'success', revoked: 3 });
  });

  const res = mockRes();
  await sessionsHandler(
    makeReq({ method: 'DELETE', cookie: cookieHeader() }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { ok: true, revoked: 3 });
  assert.match(requestedUrl, /\/v1\/auth\/sessions\?keepCurrent=true$/);
  assert.equal(requestedMethod, 'DELETE');
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('DELETE sessions accepts keepCurrent=false', async (t) => {
  let requestedUrl;

  t.mock.method(globalThis, 'fetch', async (url) => {
    requestedUrl = String(url);
    return apiResponse({ status: 'success', revoked: 1 });
  });

  const res = mockRes();
  await sessionsHandler(
    makeReq({
      method: 'DELETE',
      query: { keepCurrent: 'false' },
      cookie: cookieHeader(),
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.revoked, 1);
  assert.match(requestedUrl, /\/v1\/auth\/sessions\?keepCurrent=false$/);
  assert.ok(clearedCookies(res));
});

test('DELETE sessions rejects a non-boolean keepCurrent before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for invalid input');
  });

  const res = mockRes();
  await sessionsHandler(
    makeReq({
      method: 'DELETE',
      query: { keepCurrent: 'maybe' },
      cookie: cookieHeader(),
    }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /keepCurrent/);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('DELETE sessions refuses a cross-origin request', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for a cross-origin request');
  });

  const res = mockRes();
  await sessionsHandler(
    makeReq({
      method: 'DELETE',
      cookie: cookieHeader(),
      origin: 'https://evil.test',
    }),
    res
  );

  assert.equal(res.statusCode, 403);
  assert.equal(fetchMock.mock.callCount(), 0);
});

// ---------------------------------------------------------------------------
// DELETE /api/account/sessions/:sessionId
// ---------------------------------------------------------------------------

test('DELETE one session sends the ObjectId upstream and returns 200', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(
      String(url),
      new RegExp(`/v1/auth/sessions/${SESSION_ID}$`)
    );
    assert.equal(options.method, 'DELETE');
    return noContent();
  });

  const res = mockRes();
  await sessionHandler(
    makeReq({
      method: 'DELETE',
      query: { sessionId: SESSION_ID },
      cookie: cookieHeader(),
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { ok: true });
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('DELETE one session rejects a malformed ObjectId before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for invalid input');
  });

  for (const sessionId of ['sess-1', 'zzzzzzzzzzzzzzzzzzzzzzzz', '', ['bad']]) {
    const res = mockRes();
    await sessionHandler(
      makeReq({
        method: 'DELETE',
        query: { sessionId },
        cookie: cookieHeader(),
      }),
      res
    );

    assert.equal(res.statusCode, 400, String(sessionId));
  }

  assert.equal(fetchMock.mock.callCount(), 0);
});

test('DELETE one session maps SESSION_NOT_FOUND to friendly copy and a 404', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      { message: 'Session not found', errorCode: 'SESSION_NOT_FOUND' },
      404
    )
  );

  const res = mockRes();
  await sessionHandler(
    makeReq({
      method: 'DELETE',
      query: { sessionId: SESSION_ID },
      cookie: cookieHeader(),
    }),
    res
  );

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.errorCode, 'SESSION_NOT_FOUND');
  assert.match(res.body.message, /already ended|could not be found/i);
});

test('DELETE one session refuses cross-origin requests and other methods', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for a refused request');
  });

  const cross = mockRes();
  await sessionHandler(
    makeReq({
      method: 'DELETE',
      query: { sessionId: SESSION_ID },
      cookie: cookieHeader(),
      origin: 'https://evil.test',
    }),
    cross
  );
  assert.equal(cross.statusCode, 403);

  const wrongMethod = mockRes();
  await sessionHandler(
    makeReq({
      method: 'GET',
      query: { sessionId: SESSION_ID },
      cookie: cookieHeader(),
    }),
    wrongMethod
  );
  assert.equal(wrongMethod.statusCode, 405);
  assert.equal(wrongMethod.headers.allow, 'DELETE');
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('DELETE one session propagates SESSION_IDLE_TIMEOUT and clears cookies', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        message: 'Session expired due to inactivity',
        errorCode: 'SESSION_IDLE_TIMEOUT',
      },
      401
    )
  );

  const res = mockRes();
  await sessionHandler(
    makeReq({
      method: 'DELETE',
      query: { sessionId: SESSION_ID },
      cookie: cookieHeader(),
    }),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.errorCode, 'SESSION_IDLE_TIMEOUT');
  assert.ok(clearedCookies(res));
});
