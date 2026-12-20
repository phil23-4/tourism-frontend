import test from 'node:test';
import assert from 'node:assert/strict';

import loginHandler from '../../pages/api/session/login.js';
import verifyHandler from '../../pages/api/session/mfa/verify.js';
import setupHandler from '../../pages/api/session/mfa/setup.js';
import confirmHandler from '../../pages/api/session/mfa/confirm.js';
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

function makeReq(body, { method = 'POST', ip = '10.9.6.1', cookie } = {}) {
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

function cookieHeader(user = USER) {
  return buildSessionCookies({
    accessToken: 'access-1',
    refreshToken: 'refresh-1',
    user,
  })
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}

function cookieValue(cookies, name) {
  const cookie = (cookies || []).find((entry) =>
    entry.startsWith(`${name}=`)
  );
  if (!cookie) return null;
  return decodeURIComponent(
    cookie.split(';')[0].split('=').slice(1).join('=')
  );
}

const TOKENS = {
  access: { token: 'access-1' },
  refresh: { token: 'refresh-1' },
};

test('client login returns an MFA challenge without issuing session cookies', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        status: 'success',
        mfaRequired: true,
        mfaToken: 'challenge-1',
        expiresAt: '2026-12-20T12:00:00.000Z',
      },
      202
    )
  );

  const res = mockRes();
  await loginHandler(
    makeReq({ email: 't@example.com', password: 'password1' }, { ip: '10.9.6.1' }),
    res
  );

  assert.equal(res.statusCode, 202);
  assert.equal(res.body.mfaRequired, true);
  assert.equal(res.body.mfaToken, 'challenge-1');
  assert.equal(res.headers['set-cookie'], undefined);
});

test('client login marks the user cookie when MFA enrollment is required', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({
      user: USER,
      tokens: TOKENS,
      mfaEnrollmentRequired: true,
    })
  );

  const res = mockRes();
  await loginHandler(
    makeReq({ email: 't@example.com', password: 'password1' }, { ip: '10.9.6.2' }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.mfaEnrollmentRequired, true);
  const user = JSON.parse(cookieValue(res.headers['set-cookie'], 'user'));
  assert.equal(user.mfaEnrollmentRequired, true);
});

test('client login maps an IP allowlist denial', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      { message: 'Admin access is not allowed from this IP address', errorCode: 'ADMIN_IP_DENIED' },
      403
    )
  );

  const res = mockRes();
  await loginHandler(
    makeReq({ email: 't@example.com', password: 'password1' }, { ip: '10.9.6.3' }),
    res
  );

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.errorCode, 'ADMIN_IP_DENIED');
  assert.match(res.body.message, /not allowed from this IP/);
});

test('client MFA verification sets session cookies on a valid code', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.match(String(url), /\/v1\/auth\/mfa\/verify$/);
    return apiResponse({ user: USER, tokens: TOKENS });
  });

  const res = mockRes();
  await verifyHandler(
    makeReq(
      { mfaToken: 'challenge-1', code: '123456' },
      { ip: '10.9.6.4' }
    ),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.username, 'tendai');
  assert.equal(res.headers['set-cookie'].length, 3);
});

test('client MFA verification distinguishes invalid codes from expired challenges', async (t) => {
  let failure = {
    message: 'Invalid authentication code',
    errorCode: 'MFA_CODE_INVALID',
  };

  t.mock.method(globalThis, 'fetch', async () => apiResponse(failure, 401));

  const invalid = mockRes();
  await verifyHandler(
    makeReq(
      { mfaToken: 'challenge-1', code: '000000' },
      { ip: '10.9.6.5' }
    ),
    invalid
  );
  assert.equal(invalid.statusCode, 401);
  assert.equal(invalid.body.errorCode, 'MFA_CODE_INVALID');
  assert.match(invalid.body.message, /not correct/);

  failure = {
    message: 'MFA challenge is invalid or expired',
    errorCode: 'MFA_CHALLENGE_INVALID',
  };

  const expired = mockRes();
  await verifyHandler(
    makeReq(
      { mfaToken: 'challenge-1', code: '123456' },
      { ip: '10.9.6.6' }
    ),
    expired
  );
  assert.equal(expired.statusCode, 401);
  assert.equal(expired.body.errorCode, 'MFA_CHALLENGE_INVALID');
  assert.match(expired.body.message, /expired/);
});

test('client MFA setup returns the enrollment secret', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.match(String(url), /\/v1\/auth\/mfa\/setup$/);
    return apiResponse({
      secret: 'BASE32SECRET',
      otpauthUrl: 'otpauth://totp/visit?secret=BASE32SECRET',
      expiresAt: '2026-12-20T12:00:00.000Z',
    });
  });

  const res = mockRes();
  await setupHandler(
    makeReq(
      { password: 'password1' },
      {
        ip: '10.9.7.1',
        cookie: cookieHeader({ ...USER, mfaEnrollmentRequired: true }),
      }
    ),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.secret, 'BASE32SECRET');
});

test('a wrong client MFA setup password does not clear the session cookies', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      { message: 'Incorrect password', errorCode: 'INVALID_PASSWORD' },
      401
    )
  );

  const res = mockRes();
  await setupHandler(
    makeReq(
      { password: 'wrong-password' },
      { ip: '10.9.7.2', cookie: cookieHeader() }
    ),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.errorCode, 'INVALID_PASSWORD');
  assert.match(res.body.message, /Incorrect password/);
  assert.equal(res.headers['set-cookie'], undefined);
});

test('client MFA confirmation returns recovery codes and clears the enrollment hint', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    const target = String(url);

    if (target.endsWith('/v1/auth/mfa/confirm')) {
      return apiResponse({
        enabled: true,
        recoveryCodes: ['AAAA-BBBB', 'CCCC-DDDD'],
        revokedSessions: 1,
      });
    }

    if (target.endsWith('/v1/users/me')) {
      return apiResponse({ user: USER });
    }

    return apiResponse({}, 404);
  });

  const res = mockRes();
  await confirmHandler(
    makeReq(
      { code: '123456' },
      {
        ip: '10.9.7.3',
        cookie: cookieHeader({ ...USER, mfaEnrollmentRequired: true }),
      }
    ),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.recoveryCodes, ['AAAA-BBBB', 'CCCC-DDDD']);
  const user = JSON.parse(cookieValue(res.headers['set-cookie'], 'user'));
  assert.equal(user.mfaEnrollmentRequired, undefined);
});

test('client MFA confirmation maps an invalid code without clearing the session', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      { message: 'Invalid authentication code', errorCode: 'MFA_CODE_INVALID' },
      401
    )
  );

  const res = mockRes();
  await confirmHandler(
    makeReq(
      { code: '000000' },
      { ip: '10.9.7.4', cookie: cookieHeader() }
    ),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.errorCode, 'MFA_CODE_INVALID');
  assert.equal(res.headers['set-cookie'], undefined);
});
