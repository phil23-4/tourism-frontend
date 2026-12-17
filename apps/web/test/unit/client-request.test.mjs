import test from 'node:test';
import assert from 'node:assert/strict';

import { clientRequest } from '../../lib/client-request.js';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('clientRequest sends JSON with the same-origin credentials policy', async (t) => {
  let seen;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = { url, options };
    return jsonResponse({ ok: true });
  });

  const payload = await clientRequest('/api/account', {
    method: 'PATCH',
    body: { username: 'tendai' },
  });

  assert.deepEqual(payload, { ok: true });
  assert.equal(seen.options.credentials, 'same-origin');
  assert.equal(seen.options.headers['Content-Type'], 'application/json');
  assert.equal(seen.options.body, JSON.stringify({ username: 'tendai' }));
});

test('clientRequest forwards FormData without overriding its multipart boundary', async (t) => {
  let seen;
  const body = new FormData();
  body.append('photo', new Blob(['image'], { type: 'image/png' }), 'me.png');

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = options;
    return jsonResponse({ ok: true });
  });

  await clientRequest('/api/account/photo', { method: 'POST', body });

  assert.equal(seen.body, body);
  assert.equal(seen.headers['Content-Type'], undefined);
});

test('clientRequest exposes API error fields on the thrown error', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    jsonResponse(
      { message: 'Invalid email', errorCode: 'VALIDATION_ERROR', errors: { email: 'Bad' } },
      400
    )
  );

  await assert.rejects(
    () => clientRequest('/api/auth/forgot-password', { method: 'POST', body: {} }),
    (error) => {
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.deepEqual(error.errors, { email: 'Bad' });
      return true;
    }
  );
});
