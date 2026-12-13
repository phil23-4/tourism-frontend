import test from 'node:test';
import assert from 'node:assert/strict';

import handler from '../../pages/api/health.js';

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

test('health returns 200 when the API is reachable', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 200 }));

  const res = mockRes();
  await handler({ method: 'GET' }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.checks.api.ok, true);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('health returns 503 when the API is unreachable', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('cold start');
  });

  const res = mockRes();
  await handler({ method: 'GET' }, res);

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.status, 'degraded');
  assert.equal(res.body.checks.api.ok, false);
  assert.equal(res.body.checks.api.error, 'network');
});

test('health rejects non-GET methods', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 200 }));

  const res = mockRes();
  await handler({ method: 'POST' }, res);

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'GET, HEAD');
});
