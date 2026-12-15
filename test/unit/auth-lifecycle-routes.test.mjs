import test from 'node:test';
import assert from 'node:assert/strict';

import forgotPasswordHandler from '../../pages/api/auth/forgot-password.js';
import resetPasswordHandler from '../../pages/api/auth/reset-password.js';
import verifyEmailHandler from '../../pages/api/auth/verify-email.js';
import restoreRequestHandler from '../../pages/api/auth/restore-account/index.js';
import restoreConfirmHandler from '../../pages/api/auth/restore-account/confirm.js';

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

function makeReq(body, { ip = '10.20.0.1', origin = 'https://app.test' } = {}) {
  return {
    method: 'POST',
    body,
    headers: {
      origin,
      host: 'app.test',
      'x-forwarded-for': ip,
    },
    socket: {},
  };
}

function apiResponse(body, status = 200) {
  if (body === null) return new Response(null, { status });

  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('forgot password sends the normalised address server-side', async (t) => {
  let call;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    call = { url: String(url), options };
    return apiResponse(null, 204);
  });

  const res = mockRes();
  await forgotPasswordHandler(
    makeReq({ email: ' Tendai@Example.COM ' }, { ip: '10.20.1.1' }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.match(res.body.message, /reset link/);
  assert.ok(call.url.endsWith('/v1/auth/forgot-password'));
  assert.deepEqual(JSON.parse(call.options.body), { email: 'tendai@example.com' });
});

test('forgot password rejects invalid addresses before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(null, 204)
  );
  const res = mockRes();

  await forgotPasswordHandler(
    makeReq({ email: 'not-an-email' }, { ip: '10.20.1.2' }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('forgot password refuses cross-origin requests', async () => {
  const res = mockRes();
  await forgotPasswordHandler(
    makeReq({ email: 'tendai@example.com' }, { ip: '10.20.1.3', origin: 'https://evil.test' }),
    res
  );

  assert.equal(res.statusCode, 403);
});

test('reset password validates the new password before calling the API', async (t) => {
  const short = mockRes();
  const fetchMock = t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(null, 204)
  );

  await resetPasswordHandler(
    makeReq({ token: 'reset-token', password: 'short' }, { ip: '10.20.2.1' }),
    short
  );

  assert.equal(short.statusCode, 400);
  assert.match(short.body.message, /8 characters/);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('reset password consumes the token server-side', async (t) => {
  let call;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    call = { url: String(url), options };
    return apiResponse(null, 204);
  });

  const ok = mockRes();
  await resetPasswordHandler(
    makeReq({ token: 'reset-token', password: 'secret123' }, { ip: '10.20.2.2' }),
    ok
  );

  assert.equal(ok.statusCode, 200);
  assert.ok(call.url.endsWith('/v1/auth/reset-password'));
  assert.deepEqual(JSON.parse(call.options.body), {
    token: 'reset-token',
    password: 'secret123',
  });
});

test('reset password maps an expired token to a helpful 400', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({ message: 'Password reset failed' }, 401)
  );

  const res = mockRes();
  await resetPasswordHandler(
    makeReq({ token: 'expired', password: 'secret123' }, { ip: '10.20.2.3' }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /invalid or has expired/);
});

test('verify email consumes the token server-side', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => apiResponse(null, 204));

  const ok = mockRes();
  await verifyEmailHandler(
    makeReq({ token: 'verify-token' }, { ip: '10.20.3.1' }),
    ok
  );
  assert.equal(ok.statusCode, 200);
});

test('verify email maps invalid tokens to a helpful 400', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({ message: 'Email verification failed' }, 401)
  );

  const failed = mockRes();
  await verifyEmailHandler(
    makeReq({ token: 'expired' }, { ip: '10.20.3.2' }),
    failed
  );
  assert.equal(failed.statusCode, 400);
  assert.match(failed.body.message, /invalid or has expired/);
});

test('restore account request is enumeration-safe and sends the email server-side', async (t) => {
  let call;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    call = { url: String(url), options };
    return apiResponse(null, 204);
  });

  const res = mockRes();
  await restoreRequestHandler(
    makeReq({ email: 'Deleted@Example.com' }, { ip: '10.20.4.1' }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.match(res.body.message, /If that address/);
  assert.ok(call.url.endsWith('/v1/auth/restore-account'));
  assert.deepEqual(JSON.parse(call.options.body), {
    email: 'deleted@example.com',
  });
});

test('restore account confirm returns the pending request', async (t) => {
  let call;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    call = { url: String(url), options };
    return apiResponse(
      { status: 'success', request: { id: 'request-1', status: 'pending' } },
      201
    );
  });

  const res = mockRes();
  await restoreConfirmHandler(
    makeReq({ token: 'restore-token' }, { ip: '10.20.5.1' }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.request.status, 'pending');
  assert.ok(call.url.endsWith('/v1/auth/restore-account/confirm'));
});

test('restore account confirm maps an expired token to a helpful 400', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({ message: 'Invalid token' }, 401)
  );

  const res = mockRes();
  await restoreConfirmHandler(
    makeReq({ token: 'expired' }, { ip: '10.20.5.2' }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /invalid or has expired/);
});
