import test from 'node:test';
import assert from 'node:assert/strict';

import handler from '../../pages/api/contact.js';

// Make sure the "not configured" branch is the one under test.
for (const key of ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'CONTACT_EMAIL']) {
  delete process.env[key];
}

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

function request(body, ip = '10.0.0.1') {
  return {
    method: 'POST',
    body,
    headers: { 'x-forwarded-for': ip },
    socket: {},
  };
}

const valid = {
  name: 'Tendai Moyo',
  email: 'tendai@example.com',
  subject: 'Safari question',
  message: 'We would like to book a safari for four people next month.',
};

test('contact rejects non-POST requests', async () => {
  const res = mockRes();
  await handler({ method: 'GET', headers: {}, socket: {} }, res);

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'POST');
});

test('contact returns field errors for invalid input', async () => {
  const res = mockRes();
  await handler(request({}, '10.0.0.2'), res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.ok, false);
  assert.deepEqual(Object.keys(res.body.errors).sort(), ['email', 'message', 'name', 'subject']);
});

test('contact silently drops honeypot submissions', async () => {
  const res = mockRes();
  await handler(request({ ...valid, company: 'Spam Ltd' }, '10.0.0.3'), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
});

test('contact returns 503 when SMTP is not configured', async () => {
  const res = mockRes();
  await handler(request(valid, '10.0.0.4'), res);

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.ok, false);
  assert.match(res.body.message, /temporarily unavailable/);
});

test('contact rate-limits after five requests from one IP', async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const res = mockRes();
    await handler(request({}, '10.0.0.5'), res);
    assert.equal(res.statusCode, 400, `attempt ${attempt + 1} should pass validation`);
  }

  const limited = mockRes();
  await handler(request({}, '10.0.0.5'), limited);

  assert.equal(limited.statusCode, 429);
  assert.ok(Number(limited.headers['retry-after']) >= 1);
});

test('contact refuses a non-object body', async () => {
  const res = mockRes();
  await handler(request('not json', '10.0.0.6'), res);

  assert.equal(res.statusCode, 400);
});
