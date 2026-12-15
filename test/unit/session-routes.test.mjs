import test from 'node:test';
import assert from 'node:assert/strict';

import loginHandler from '../../pages/api/session/login.js';
import logoutHandler from '../../pages/api/session/logout.js';
import refreshHandler from '../../pages/api/session/refresh.js';
import registerHandler from '../../pages/api/session/register.js';
import sessionHandler from '../../pages/api/session/index.js';

process.env.NODE_ENV = 'test';

function mockRes() {
  return {
    headers: {},
    statusCode: 200,
    body: undefined,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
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

function makeReq(body, { method = 'POST', ip = '10.9.0.1', cookie } = {}) {
  return {
    method,
    body,
    headers: {
      origin: 'https://app.test',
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

const sessionPayload = {
  user: { id: 'u1', username: 'tendai', email: 't@example.com', role: 'user', password: 'secret' },
  tokens: { access: { token: 'access-1' }, refresh: { token: 'refresh-1' } },
};

test('login sets HttpOnly session cookies and returns a sanitised user', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => apiResponse(sessionPayload));

  const res = mockRes();
  await loginHandler(makeReq({ email: 'T@Example.com', password: 'secret123' }, { ip: '10.9.1.1' }), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.username, 'tendai');
  assert.equal(res.body.user.password, undefined);

  const cookies = res.headers['set-cookie'];
  assert.equal(cookies.length, 3);
  assert.ok(cookies.some((cookie) => /^jwt=access-1;.*HttpOnly/.test(cookie)));
  assert.ok(cookies.some((cookie) => /^refresh=refresh-1;.*HttpOnly/.test(cookie)));
  assert.ok(cookies.some((cookie) => cookie.startsWith('user=') && !cookie.includes('HttpOnly')));
});

test('login maps API 401 to invalid credentials', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({ message: 'Incorrect email or password' }, 401)
  );

  const res = mockRes();
  await loginHandler(makeReq({ email: 'a@b.co', password: 'nope' }, { ip: '10.9.1.2' }), res);

  assert.equal(res.statusCode, 401);
  assert.match(res.body.message, /Incorrect email or password/);
});

test('login rejects non-POST and cross-origin requests', async () => {
  const getRes = mockRes();
  await loginHandler(makeReq(null, { method: 'GET' }), getRes);
  assert.equal(getRes.statusCode, 405);

  const crossRes = mockRes();
  const crossReq = makeReq({ email: 'a@b.co', password: 'x' });
  crossReq.headers.origin = 'https://evil.test';
  await loginHandler(crossReq, crossRes);
  assert.equal(crossRes.statusCode, 403);
});

test('login validates the body before calling the API', async () => {
  const res = mockRes();
  await loginHandler(makeReq({ email: '' }, { ip: '10.9.1.3' }), res);

  assert.equal(res.statusCode, 400);
});

test('register validates the password rule before calling the API', async () => {
  const res = mockRes();
  await registerHandler(
    makeReq({ username: 'tendai', email: 't@example.com', password: 'short' }, { ip: '10.9.2.1' }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /8 characters/);
});

test('register sets the session on success', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => apiResponse(sessionPayload));

  const res = mockRes();
  await registerHandler(
    makeReq(
      { username: 'tendai', email: 't@example.com', password: 'secret123' },
      { ip: '10.9.2.2' }
    ),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.username, 'tendai');
  assert.equal(res.headers['set-cookie'].length, 3);
});

test('register accepts the enumeration-safe 202 response without signing in', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      { status: 'success', message: 'Check your inbox for the next steps.' },
      202
    )
  );

  const res = mockRes();
  await registerHandler(
    makeReq(
      { username: 'tendai', email: 't@example.com', password: 'secret123' },
      { ip: '10.9.2.3' }
    ),
    res
  );

  assert.equal(res.statusCode, 202);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.checkEmail, true);
  assert.equal(res.body.user, null);
  assert.equal(res.headers['set-cookie'], undefined);
});

test('logout calls the API and clears every cookie', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => apiResponse({}));

  const res = mockRes();
  await logoutHandler(makeReq({}, { ip: '10.9.3.1', cookie: 'refresh=refresh-1' }), res);

  assert.equal(res.statusCode, 200);
  for (const cookie of res.headers['set-cookie']) {
    assert.match(cookie, /Max-Age=0/);
  }
});

test('refresh without a token clears the session', async () => {
  const res = mockRes();
  await refreshHandler(makeReq({}, { ip: '10.9.4.1' }), res);

  assert.equal(res.statusCode, 401);
  assert.match(res.headers['set-cookie'][0], /Max-Age=0/);
});

test('refresh rotates both cookies', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({ access: { token: 'access-2' }, refresh: { token: 'refresh-2' } })
  );

  const res = mockRes();
  await refreshHandler(makeReq({}, { ip: '10.9.4.2', cookie: 'refresh=refresh-1' }), res);

  assert.equal(res.statusCode, 200);

  const cookies = res.headers['set-cookie'];
  assert.ok(cookies.some((cookie) => cookie.startsWith('jwt=access-2;')));
  assert.ok(cookies.some((cookie) => cookie.startsWith('refresh=refresh-2;')));
});

test('session status reports the signed-in user', async () => {
  const user = encodeURIComponent(JSON.stringify({ id: 'u1', username: 'tendai' }));
  const res = mockRes();

  await sessionHandler(
    {
      method: 'GET',
      headers: { cookie: `jwt=access; refresh=refresh; user=${user}` },
    },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.authenticated, true);
  assert.equal(res.body.user.id, 'u1');
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('login is rate limited after repeated attempts from one IP', async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const res = mockRes();
    await loginHandler(makeReq({}, { ip: '10.9.5.1' }), res);
    assert.equal(res.statusCode, 400, `attempt ${attempt + 1}`);
  }

  const limited = mockRes();
  await loginHandler(makeReq({}, { ip: '10.9.5.1' }), limited);

  assert.equal(limited.statusCode, 429);
  assert.ok(Number(limited.headers['retry-after']) >= 1);
});
