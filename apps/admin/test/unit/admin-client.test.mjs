import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminClientError, adminRequest } from '../../lib/admin-client.js';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('adminRequest sends JSON with the same-origin credentials policy', async (t) => {
  let seen;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = { url, options };
    return jsonResponse({ ok: true });
  });

  const payload = await adminRequest('/api/admin/bookings', {
    method: 'PATCH',
    body: { status: 'confirmed' },
  });

  assert.deepEqual(payload, { ok: true });
  assert.equal(seen.url, '/api/admin/bookings');
  assert.equal(seen.options.credentials, 'same-origin');
  assert.equal(seen.options.cache, 'no-store');
  assert.equal(seen.options.headers['Content-Type'], 'application/json');
  assert.equal(seen.options.body, JSON.stringify({ status: 'confirmed' }));
});

test('adminRequest forwards FormData without overriding its multipart boundary', async (t) => {
  let seen;
  const body = new FormData();
  body.append('cover', new Blob(['image'], { type: 'image/png' }), 'cover.png');

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = options;
    return jsonResponse({ ok: true });
  });

  await adminRequest('/api/admin/destinations', { method: 'POST', body });

  assert.equal(seen.body, body);
  assert.equal(seen.headers['Content-Type'], undefined);
});

test('adminRequest exposes API error fields on the thrown error', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    jsonResponse(
      {
        ok: false,
        message: 'Invalid email',
        errorCode: 'VALIDATION_ERROR',
        errors: { email: 'Bad' },
      },
      400
    )
  );

  await assert.rejects(
    () => adminRequest('/api/admin/users', { method: 'POST', body: {} }),
    (error) => {
      assert.ok(error instanceof AdminClientError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.deepEqual(error.errors, { email: 'Bad' });
      return true;
    }
  );
});

test('adminRequest returns null for 204 responses', async (t) => {
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(null, { status: 204 })
  );

  const payload = await adminRequest('/api/admin/users/u1', {
    method: 'DELETE',
  });

  assert.equal(payload, null);
});

test('adminRequest maps network failures to a NETWORK_ERROR', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('offline');
  });

  await assert.rejects(
    () => adminRequest('/api/admin/bookings'),
    (error) => {
      assert.ok(error instanceof AdminClientError);
      assert.equal(error.status, 0);
      assert.equal(error.errorCode, 'NETWORK_ERROR');
      return true;
    }
  );
});
