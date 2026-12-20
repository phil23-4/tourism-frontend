import test from 'node:test';
import assert from 'node:assert/strict';

import loginHandler from '../../pages/api/session/login.js';
import verifyHandler from '../../pages/api/session/mfa/verify.js';
import setupHandler from '../../pages/api/session/mfa/setup.js';
import confirmHandler from '../../pages/api/session/mfa/confirm.js';
import statusHandler from '../../pages/api/session/mfa/status.js';
import disableHandler from '../../pages/api/session/mfa/disable.js';
import recoveryCodesHandler from '../../pages/api/session/mfa/recovery-codes.js';
import { buildAdminSessionCookies } from '../../lib/admin-session.js';

process.env.NODE_ENV = 'test';

const ADMIN = {
  id: 'u-admin',
  username: 'Admin',
  email: 'admin@example.com',
  role: 'admin',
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

function makeReq(body, { method = 'POST', ip = '10.8.0.1', cookie } = {}) {
  return {
    method,
    body,
    headers: {
      origin: 'https://admin.test',
      host: 'admin.test',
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

function cookieHeader(user = ADMIN) {
  return buildAdminSessionCookies({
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

test('admin login returns an MFA challenge without issuing session cookies', async (t) => {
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
    makeReq({ email: 'admin@example.com', password: 'password1' }, { ip: '10.8.1.1' }),
    res
  );

  assert.equal(res.statusCode, 202);
  assert.equal(res.body.mfaRequired, true);
  assert.equal(res.body.mfaToken, 'challenge-1');
  assert.equal(res.body.expiresAt, '2026-12-20T12:00:00.000Z');
  assert.equal(res.headers['set-cookie'], undefined);
});

test('admin login marks the user cookie when MFA enrollment is required', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({
      user: ADMIN,
      tokens: TOKENS,
      mfaEnrollmentRequired: true,
    })
  );

  const res = mockRes();
  await loginHandler(
    makeReq({ email: 'admin@example.com', password: 'password1' }, { ip: '10.8.1.2' }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.mfaEnrollmentRequired, true);
  assert.equal(res.body.user.mfaEnrollmentRequired, true);

  const user = JSON.parse(
    cookieValue(res.headers['set-cookie'], 'admin_user')
  );
  assert.equal(user.mfaEnrollmentRequired, true);
  assert.ok(
    res.headers['set-cookie'].some((cookie) =>
      cookie.startsWith('admin_jwt=access-1;')
    )
  );
});

test('admin login maps an IP allowlist denial', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        message: 'Admin access is not allowed from this IP address',
        errorCode: 'ADMIN_IP_DENIED',
      },
      403
    )
  );

  const res = mockRes();
  await loginHandler(
    makeReq({ email: 'admin@example.com', password: 'password1' }, { ip: '10.8.1.3' }),
    res
  );

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.errorCode, 'ADMIN_IP_DENIED');
  assert.match(res.body.message, /not allowed from this IP/);
  assert.equal(res.headers['set-cookie'], undefined);
});

test('admin MFA verification sets session cookies on a valid code', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.match(String(url), /\/v1\/auth\/mfa\/verify$/);
    return apiResponse({ user: ADMIN, tokens: TOKENS });
  });

  const res = mockRes();
  await verifyHandler(
    makeReq(
      { mfaToken: 'challenge-1', code: '123456' },
      { ip: '10.8.2.1' }
    ),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.id, ADMIN.id);
  assert.equal(res.headers['set-cookie'].length, 3);
});

test('admin MFA verification maps invalid and expired challenges', async (t) => {
  let failure = {
    message: 'Invalid authentication code',
    errorCode: 'MFA_CODE_INVALID',
  };

  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(failure, 401)
  );

  const invalid = mockRes();
  await verifyHandler(
    makeReq(
      { mfaToken: 'challenge-1', code: '000000' },
      { ip: '10.8.2.2' }
    ),
    invalid
  );
  assert.equal(invalid.statusCode, 401);
  assert.equal(invalid.body.errorCode, 'MFA_CODE_INVALID');
  assert.match(invalid.body.message, /not correct/);
  assert.equal(invalid.headers['set-cookie'], undefined);

  failure = {
    message: 'MFA challenge is invalid or expired',
    errorCode: 'MFA_CHALLENGE_INVALID',
  };

  const expired = mockRes();
  await verifyHandler(
    makeReq(
      { mfaToken: 'challenge-1', code: '123456' },
      { ip: '10.8.2.3' }
    ),
    expired
  );
  assert.equal(expired.statusCode, 401);
  assert.equal(expired.body.errorCode, 'MFA_CHALLENGE_INVALID');
  assert.match(expired.body.message, /expired/);
});

test('admin MFA setup returns the enrollment secret', async (t) => {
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
      { ip: '10.8.3.1', cookie: cookieHeader({ ...ADMIN, mfaEnrollmentRequired: true }) }
    ),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.secret, 'BASE32SECRET');
  assert.match(res.body.otpauthUrl, /^otpauth:\/\//);
});

test('a wrong admin MFA setup password does not clear the session cookies', async (t) => {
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
      { ip: '10.8.3.2', cookie: cookieHeader() }
    ),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.errorCode, 'INVALID_PASSWORD');
  assert.match(res.body.message, /Incorrect password/);
  assert.equal(res.headers['set-cookie'], undefined);
});

test('admin MFA confirmation returns recovery codes and clears the enrollment hint', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    const target = String(url);

    if (target.endsWith('/v1/auth/mfa/confirm')) {
      return apiResponse({
        enabled: true,
        recoveryCodes: ['AAAA-BBBB', 'CCCC-DDDD'],
        revokedSessions: 2,
      });
    }

    if (target.endsWith('/v1/users/me')) {
      return apiResponse({ user: ADMIN });
    }

    return apiResponse({}, 404);
  });

  const res = mockRes();
  await confirmHandler(
    makeReq(
      { code: '123456' },
      {
        ip: '10.8.4.1',
        cookie: cookieHeader({ ...ADMIN, mfaEnrollmentRequired: true }),
      }
    ),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.recoveryCodes, ['AAAA-BBBB', 'CCCC-DDDD']);
  assert.equal(res.body.revokedSessions, 2);

  const user = JSON.parse(
    cookieValue(res.headers['set-cookie'], 'admin_user')
  );
  assert.equal(user.mfaEnrollmentRequired, undefined);
});

test('admin MFA confirmation maps an invalid code without clearing the session', async (t) => {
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
      { ip: '10.8.4.2', cookie: cookieHeader() }
    ),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.errorCode, 'MFA_CODE_INVALID');
  assert.equal(res.headers['set-cookie'], undefined);
});

test('admin MFA status returns the enrollment and recovery-code state', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.match(String(url), /\/v1\/auth\/mfa\/status$/);
    return apiResponse({
      status: 'success',
      mfa: {
        enabled: true,
        recoveryCodesRemaining: 7,
        confirmedAt: '2026-12-20T10:00:00.000Z',
      },
    });
  });

  const res = mockRes();
  await statusHandler(
    makeReq(null, { method: 'GET', ip: '10.8.5.1', cookie: cookieHeader() }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.mfa, {
    enabled: true,
    recoveryCodesRemaining: 7,
    confirmedAt: '2026-12-20T10:00:00.000Z',
  });
});

test('admin MFA disable forwards password and code and returns revoked sessions', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(String(url), /\/v1\/auth\/mfa\/disable$/);
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), {
      password: 'password1',
      code: '123456',
    });
    return apiResponse({
      status: 'success',
      enabled: false,
      method: 'totp',
      revokedSessions: 2,
    });
  });

  const res = mockRes();
  await disableHandler(
    makeReq(
      { password: 'password1', code: ' 123456 ' },
      { ip: '10.8.5.2', cookie: cookieHeader() }
    ),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.enabled, false);
  assert.equal(res.body.revokedSessions, 2);
});

test('admin MFA disable maps the policy refusal clearly', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        message: 'MFA is required for this role by the security policy',
        errorCode: 'MFA_REQUIRED_BY_POLICY',
      },
      409
    )
  );

  const res = mockRes();
  await disableHandler(
    makeReq(
      { password: 'password1', code: '123456' },
      { ip: '10.8.5.3', cookie: cookieHeader() }
    ),
    res
  );

  assert.equal(res.statusCode, 409);
  assert.equal(res.body.errorCode, 'MFA_REQUIRED_BY_POLICY');
  assert.match(res.body.message, /required for your role/);
});

test('admin MFA recovery codes are regenerated with password and code', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(String(url), /\/v1\/auth\/mfa\/recovery-codes$/);
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), {
      password: 'password1',
      code: '123456',
    });
    return apiResponse({
      status: 'success',
      recoveryCodes: ['AAAA-BBBB', 'CCCC-DDDD'],
    });
  });

  const res = mockRes();
  await recoveryCodesHandler(
    makeReq(
      { password: 'password1', code: '123456' },
      { ip: '10.8.5.4', cookie: cookieHeader() }
    ),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.recoveryCodes, ['AAAA-BBBB', 'CCCC-DDDD']);
});
