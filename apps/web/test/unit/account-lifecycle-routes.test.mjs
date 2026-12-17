import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';

import accountHandler from '../../pages/api/account/index.js';
import notificationsHandler from '../../pages/api/account/notifications.js';
import verificationHandler from '../../pages/api/account/verification.js';
import deactivateHandler from '../../pages/api/account/deactivate.js';
import photoHandler from '../../pages/api/account/photo.js';

process.env.NODE_ENV = 'test';

const COOKIE = `jwt=access-1; refresh=refresh-1; user=${encodeURIComponent(
  JSON.stringify({ id: 'u1', username: 'tendai', email: 'tendai@example.com', role: 'user' })
)}`;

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
  cookie = COOKIE,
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
  if (body === null) return new Response(null, { status });

  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function clearedCookies(res) {
  const cookies = res.headers['set-cookie'];
  const list = Array.isArray(cookies) ? cookies : [cookies];
  return list.filter(Boolean);
}

test('notification preferences load through the session BFF', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.ok(String(url).endsWith('/v1/notifications/preferences'));
    return apiResponse({
      status: 'success',
      preferences: { bookingUpdates: true, reminders: false, sms: false },
    });
  });

  const res = mockRes();
  await notificationsHandler(makeReq(), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.preferences.reminders, false);
});

test('notification preferences validate and forward updates', async (t) => {
  let body;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    body = JSON.parse(options.body);
    return apiResponse({ status: 'success', preferences: body });
  });

  const res = mockRes();
  await notificationsHandler(
    makeReq({ method: 'PATCH', body: { reminders: false } }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(body, { reminders: false });

  const invalid = mockRes();
  await notificationsHandler(
    makeReq({ method: 'PATCH', body: { reminders: 'no' } }),
    invalid
  );
  assert.equal(invalid.statusCode, 400);
});

test('notification updates refuse cross-origin requests', async () => {
  const res = mockRes();
  await notificationsHandler(
    makeReq({
      method: 'PATCH',
      body: { reminders: false },
      origin: 'https://evil.test',
    }),
    res
  );

  assert.equal(res.statusCode, 403);
});

test('verification email is requested with the signed-in session', async (t) => {
  let call;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    call = { url: String(url), options };
    return apiResponse(null, 204);
  });

  const res = mockRes();
  await verificationHandler(makeReq({ method: 'POST' }), res);

  assert.equal(res.statusCode, 200);
  assert.ok(call.url.endsWith('/v1/auth/send-verification-email'));
  assert.match(call.options.headers.Authorization, /^Bearer access-1$/);
});

test('deactivation revokes the local session cookies', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.ok(String(url).endsWith('/v1/users/deactivate'));
    return apiResponse(null, 204);
  });

  const res = mockRes();
  await deactivateHandler(makeReq({ method: 'POST' }), res);

  assert.equal(res.statusCode, 200);
  const cookies = clearedCookies(res);
  assert.ok(cookies.length >= 3);
  assert.ok(cookies.every((cookie) => /Max-Age=0/.test(cookie)));
});

test('account deletion sends the owner reason and clears cookies', async (t) => {
  let call;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    call = { url: String(url), options };
    return apiResponse(null, 204);
  });

  const res = mockRes();
  await accountHandler(makeReq({ method: 'DELETE' }), res);

  assert.equal(res.statusCode, 200);
  assert.ok(call.url.endsWith('/v1/users/u1'));
  assert.equal(call.options.method, 'DELETE');
  assert.match(JSON.parse(call.options.body).reason, /account owner/);
  assert.ok(clearedCookies(res).every((cookie) => /Max-Age=0/.test(cookie)));
});

test('profile photo upload is parsed and forwarded as multipart', async (t) => {
  let outgoing;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (String(url).endsWith('/v1/profiles/me')) {
      outgoing = options.body;
      return apiResponse({
        status: 'success',
        data: { id: 'p1', photo: { url: 'https://res.cloudinary.com/demo/photo.jpg' } },
      });
    }

    throw new Error(`unexpected request ${url}`);
  });

  const form = new FormData();
  form.append(
    'photo',
    new Blob(['fake-image-bytes'], { type: 'image/png' }),
    'me.png'
  );
  const webRequest = new Request('http://app.test/api/account/photo', {
    method: 'POST',
    body: form,
  });
  const contentType = webRequest.headers.get('content-type');
  const buffer = Buffer.from(await webRequest.arrayBuffer());
  const stream = Readable.from([buffer]);
  stream.method = 'POST';
  stream.headers = {
    origin: 'https://app.test',
    host: 'app.test',
    cookie: COOKIE,
    'content-type': contentType,
    'content-length': String(buffer.length),
  };
  stream.socket = {};

  const res = mockRes();
  await photoHandler(stream, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.profile.photo.url, 'https://res.cloudinary.com/demo/photo.jpg');
  assert.ok(outgoing instanceof FormData);
  assert.equal(outgoing.get('photo').name, 'me.png');
});

test('profile photo upload rejects unsupported file types', async () => {
  const form = new FormData();
  form.append('photo', new Blob(['not-an-image'], { type: 'text/plain' }), 'notes.txt');
  const webRequest = new Request('http://app.test/api/account/photo', {
    method: 'POST',
    body: form,
  });
  const contentType = webRequest.headers.get('content-type');
  const buffer = Buffer.from(await webRequest.arrayBuffer());
  const stream = Readable.from([buffer]);
  stream.method = 'POST';
  stream.headers = {
    origin: 'https://app.test',
    host: 'app.test',
    cookie: COOKIE,
    'content-type': contentType,
    'content-length': String(buffer.length),
  };
  stream.socket = {};

  const res = mockRes();
  await photoHandler(stream, res);

  assert.equal(res.statusCode, 415);
});
