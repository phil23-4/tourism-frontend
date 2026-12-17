import test from 'node:test';
import assert from 'node:assert/strict';

import accountHandler from '../../pages/api/account/index.js';
import profileHandler from '../../pages/api/account/profile.js';
import passwordHandler from '../../pages/api/account/password.js';

process.env.NODE_ENV = 'test';

const USER = {
  id: 'u1',
  username: 'tendai',
  email: 'tendai@example.com',
  role: 'user',
  isEmailVerified: true,
  profile: { photo: { url: 'https://ui-avatars.com/api/?name=Tendai' } },
};

const PROFILE = {
  id: 'p1',
  personal_info: { firstName: 'Tendai', lastName: 'Moyo', age: 38 },
  contact_details: {
    phone: { mobile: '+263 77 100 1001' },
    email: { personal: 'tendai@example.com' },
  },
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

function makeReq({
  method = 'GET',
  body,
  cookie = `jwt=access-1; refresh=refresh-1; user=${encodeURIComponent(
    JSON.stringify({ id: 'u1', username: 'tendai', email: 'tendai@example.com', role: 'user' })
  )}`,
  origin = 'https://app.test',
  host = 'app.test',
} = {}) {
  return {
    method,
    body,
    headers: { origin, host, cookie },
    socket: {},
  };
}

function apiResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function findUserCookie(res) {
  const cookies = res.headers['set-cookie'];
  const list = Array.isArray(cookies) ? cookies : [cookies];
  const userCookie = list.find((cookie) => cookie.startsWith('user='));
  if (!userCookie) return null;
  return JSON.parse(decodeURIComponent(userCookie.split(';')[0].slice('user='.length)));
}

test('GET /api/account returns the signed-in user and their profile', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls.push(String(url));

    if (url.endsWith('/v1/users/me')) {
      return apiResponse({ status: 'success', user: USER });
    }
    if (url.endsWith('/v1/profiles/me')) {
      return apiResponse({ status: 'success', data: PROFILE });
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await accountHandler(makeReq(), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.id, 'u1');
  assert.deepEqual(res.body.profile, PROFILE);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(calls.length, 2);
});

test('GET /api/account treats a missing profile as an empty profile', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.endsWith('/v1/users/me')) {
      return apiResponse({ status: 'success', user: USER });
    }
    return apiResponse({ message: 'Profile not found' }, 404);
  });

  const res = mockRes();
  await accountHandler(makeReq(), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.profile, null);
});

test('GET /api/account returns 401 when no session tokens are present', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called without tokens');
  });

  const res = mockRes();
  await accountHandler(
    makeReq({ cookie: `user=${encodeURIComponent(JSON.stringify({ id: 'u1' }))}` }),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.ok(
    res.headers['set-cookie'].some((cookie) => cookie.startsWith('jwt=') && cookie.includes('Max-Age=0'))
  );
});

test('GET /api/account refreshes an expired access token and retries', async (t) => {
  let userCalls = 0;
  const seenAuth = [];

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seenAuth.push(options.headers.Authorization);

    if (url.endsWith('/v1/auth/refresh-tokens')) {
      return apiResponse({
        access: { token: 'access-2' },
        refresh: { token: 'refresh-2' },
      });
    }

    if (url.endsWith('/v1/users/me')) {
      userCalls += 1;
      return userCalls === 1
        ? apiResponse({ message: 'Please authenticate' }, 401)
        : apiResponse({ status: 'success', user: USER });
    }

    if (url.endsWith('/v1/profiles/me')) {
      return apiResponse({ status: 'success', data: PROFILE });
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await accountHandler(makeReq(), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.id, 'u1');
  assert.deepEqual(seenAuth.slice(0, 3), [
    'Bearer access-1',
    undefined,
    'Bearer access-2',
  ]);
  assert.ok(res.headers['set-cookie'].some((cookie) => cookie.startsWith('jwt=access-2')));
  assert.ok(res.headers['set-cookie'].some((cookie) => cookie.startsWith('refresh=refresh-2')));
});

test('PATCH /api/account updates the user and refreshes the UI cookie', async (t) => {
  let requestBody;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(url.endsWith('/v1/users/u1'));
    assert.equal(options.method, 'PATCH');
    requestBody = JSON.parse(options.body);
    return apiResponse({
      ...USER,
      username: 'tendai-new',
      email: 'new@example.com',
    });
  });

  const res = mockRes();
  await accountHandler(
    makeReq({
      method: 'PATCH',
      body: { username: ' tendai-new ', email: ' NEW@Example.com ' },
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(requestBody, {
    username: 'tendai-new',
    email: 'new@example.com',
  });
  assert.equal(res.body.user.username, 'tendai-new');
  assert.deepEqual(findUserCookie(res), {
    id: 'u1',
    username: 'tendai-new',
    email: 'new@example.com',
    role: 'user',
  });
});

test('PATCH /api/account maps duplicate emails to a friendly 409', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({ message: 'Email already taken', errorCode: 'EMAIL_TAKEN' }, 409)
  );

  const res = mockRes();
  await accountHandler(
    makeReq({
      method: 'PATCH',
      body: { username: 'tendai', email: 'taken@example.com' },
    }),
    res
  );

  assert.equal(res.statusCode, 409);
  assert.match(res.body.message, /already used/);
});

test('PATCH /api/account maps duplicate usernames to a friendly 409', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({ message: 'Duplicate field value', errorCode: 'DUPLICATE_KEY' }, 409)
  );

  const res = mockRes();
  await accountHandler(
    makeReq({
      method: 'PATCH',
      body: { username: 'taken-username', email: 'tendai@example.com' },
    }),
    res
  );

  assert.equal(res.statusCode, 409);
  assert.match(res.body.message, /username/);
});

test('PATCH /api/account refuses cross-origin requests', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for a cross-origin request');
  });

  const res = mockRes();
  await accountHandler(
    makeReq({
      method: 'PATCH',
      body: { username: 'tendai', email: 'tendai@example.com' },
      origin: 'https://evil.test',
    }),
    res
  );

  assert.equal(res.statusCode, 403);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('PATCH /api/account/profile creates a profile when none exists yet', async (t) => {
  let createBody;
  const calls = [];

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({
      path: new URL(url).pathname,
      method: options.method,
      auth: options.headers.Authorization,
    });

    if (url.endsWith('/v1/profiles/me')) {
      return apiResponse({ message: 'Profile not found' }, 404);
    }

    if (url.endsWith('/v1/profiles')) {
      createBody = JSON.parse(options.body);
      return apiResponse({ status: 'success', newProfile: PROFILE }, 201);
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await profileHandler(
    makeReq({
      method: 'PATCH',
      body: {
        personal_info: { firstName: ' Tendai ', lastName: 'Moyo', age: '38' },
      },
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.profile, PROFILE);
  assert.deepEqual(createBody, {
    personal_info: { firstName: 'Tendai', lastName: 'Moyo', age: 38 },
  });
  assert.deepEqual(
    calls.map((call) => `${call.method} ${call.path}`),
    ['PATCH /v1/profiles/me', 'POST /v1/profiles']
  );
  assert.ok(calls.every((call) => call.auth === 'Bearer access-1'));
});

test('PATCH /api/account/profile validates the payload before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for invalid input');
  });

  const res = mockRes();
  await profileHandler(
    makeReq({
      method: 'PATCH',
      body: { contact_details: { email: { personal: 'nope' } } },
    }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /valid personal email/);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('PATCH /api/account/profile forwards normalised emergency contacts', async (t) => {
  let requestBody;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(url.endsWith('/v1/profiles/me'));
    requestBody = JSON.parse(options.body);
    return apiResponse({
      status: 'success',
      data: {
        ...PROFILE,
        emergency_contacts: [{ name: 'Rudo', phone: '+263 77 000 0000' }],
      },
    });
  });

  const res = mockRes();
  await profileHandler(
    makeReq({
      method: 'PATCH',
      body: {
        emergency_contacts: [
          { name: ' Rudo ', phone: ' +263 77 000 0000 ', notes: '' },
        ],
      },
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(requestBody, {
    emergency_contacts: [{ name: 'Rudo', phone: '+263 77 000 0000' }],
  });
  assert.equal(res.body.profile.emergency_contacts[0].name, 'Rudo');
});

test('PATCH /api/account/password changes the password and clears the session', async (t) => {
  let requestBody;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(url.endsWith('/v1/auth/change-password'));
    requestBody = JSON.parse(options.body);
    return apiResponse({ status: 'Ok', message: 'Password changed successfully' });
  });

  const res = mockRes();
  await passwordHandler(
    makeReq({
      method: 'PATCH',
      body: {
        currentPassword: 'OldPass1',
        password: 'NewPass2',
        confirmPassword: 'NewPass2',
      },
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.signedOut, true);
  assert.deepEqual(requestBody, {
    currentPassword: 'OldPass1',
    password: 'NewPass2',
  });
  assert.equal(
    res.headers['set-cookie'].filter((cookie) => cookie.includes('Max-Age=0')).length,
    3
  );
});

test('PATCH /api/account/password explains an incorrect current password', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({ message: 'Passwords do not match!' }, 400)
  );

  const res = mockRes();
  await passwordHandler(
    makeReq({
      method: 'PATCH',
      body: { currentPassword: 'WrongOld1', password: 'NewPass2' },
    }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /current password is incorrect/);
});
