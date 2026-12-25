import test from 'node:test';
import assert from 'node:assert/strict';

import emailChangeHandler from '../../pages/api/account/email-change.js';
import confirmHandler from '../../pages/api/auth/email-change/confirm.js';

process.env.NODE_ENV = 'test';

const USER_COOKIE = encodeURIComponent(
  JSON.stringify({
    id: 'u1',
    username: 'tendai',
    email: 'tendai@example.com',
    role: 'user',
  })
);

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
  origin = 'https://app.test',
  host = 'app.test',
} = {}) {
  return {
    method,
    body,
    headers: {
      origin,
      host,
      cookie: `jwt=access-1; refresh=refresh-1; user=${USER_COOKIE}`,
    },
    socket: {},
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('GET /api/account/email-change returns the pending state', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(String(url).endsWith('/v1/auth/email-change'));
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.Authorization, 'Bearer access-1');
    return jsonResponse({
      status: 'success',
      pendingEmail: 'new@example.com',
      requestedAt: '2026-12-24T12:00:00.000Z',
      expiresAt: '2026-12-25T12:00:00.000Z',
    });
  });

  const res = mockRes();
  await emailChangeHandler(makeReq(), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.pendingEmail, 'new@example.com');
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('POST /api/account/email-change validates and forwards reauthentication', async (t) => {
  let requestBody;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(String(url).endsWith('/v1/auth/email-change'));
    assert.equal(options.method, 'POST');
    requestBody = JSON.parse(options.body);
    return jsonResponse(
      {
        status: 'success',
        pendingEmail: 'new@example.com',
        requestedAt: '2026-12-24T12:00:00.000Z',
        expiresAt: '2026-12-25T12:00:00.000Z',
      },
      202
    );
  });

  const res = mockRes();
  await emailChangeHandler(
    makeReq({
      method: 'POST',
      body: {
        newEmail: ' NEW@Example.com ',
        currentPassword: 'password1',
        mfaCode: ' 123456 ',
      },
    }),
    res
  );

  assert.equal(res.statusCode, 202);
  assert.deepEqual(requestBody, {
    newEmail: 'new@example.com',
    currentPassword: 'password1',
    mfaCode: '123456',
  });
  assert.equal(res.body.pendingEmail, 'new@example.com');
});

test('POST /api/account/email-change reports wrong-step-up credentials without signing out', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    jsonResponse(
      {
        message: 'Incorrect password',
        errorCode: 'INVALID_PASSWORD',
      },
      401
    )
  );

  const res = mockRes();
  await emailChangeHandler(
    makeReq({
      method: 'POST',
      body: {
        newEmail: 'new@example.com',
        currentPassword: 'wrong-password',
      },
    }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /current password is incorrect/i);
  assert.equal(res.headers['set-cookie'], undefined);
});

test('POST /api/account/email-change validates before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for invalid input');
  });

  const res = mockRes();
  await emailChangeHandler(
    makeReq({
      method: 'POST',
      body: { newEmail: 'bad', currentPassword: '' },
    }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.ok(res.body.errors.newEmail);
  assert.ok(res.body.errors.currentPassword);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('DELETE /api/account/email-change cancels the pending change', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(String(url).endsWith('/v1/auth/email-change'));
    assert.equal(options.method, 'DELETE');
    return new Response(null, { status: 204 });
  });

  const res = mockRes();
  await emailChangeHandler(makeReq({ method: 'DELETE' }), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
});

test('POST /api/auth/email-change/confirm consumes the token and reports revoked sessions', async (t) => {
  let requestBody;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(String(url).endsWith('/v1/auth/email-change/confirm'));
    assert.equal(options.method, 'POST');
    requestBody = JSON.parse(options.body);
    return jsonResponse({ status: 'success', sessionsRevoked: 2 }, 200);
  });

  const res = mockRes();
  await confirmHandler(
    makeReq({ method: 'POST', body: { token: ' confirm-token ' } }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.sessionsRevoked, 2);
  assert.deepEqual(requestBody, { token: 'confirm-token' });
});

test('POST /api/auth/email-change/confirm hides invalid or expired link details', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    jsonResponse(
      {
        message: 'Email change link is invalid or expired',
        errorCode: 'EMAIL_CHANGE_TOKEN_INVALID',
      },
      401
    )
  );

  const res = mockRes();
  await confirmHandler(
    makeReq({ method: 'POST', body: { token: 'expired-token' } }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /invalid or has expired/i);
});
