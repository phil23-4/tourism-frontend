import test from 'node:test';
import assert from 'node:assert/strict';

import { ApiError, apiRequest, apiUrl, normalizeApiOrigin } from '@visit-zimbabwe/shared/api';

const DEFAULT_ORIGIN = 'https://api-tourism.onrender.com';

test('normalizeApiOrigin returns the default for empty values', () => {
  assert.equal(normalizeApiOrigin(undefined), DEFAULT_ORIGIN);
  assert.equal(normalizeApiOrigin(''), DEFAULT_ORIGIN);
  assert.equal(normalizeApiOrigin('   '), DEFAULT_ORIGIN);
});

test('normalizeApiOrigin strips trailing slashes', () => {
  assert.equal(normalizeApiOrigin('https://api.example.com/'), 'https://api.example.com');
  assert.equal(normalizeApiOrigin('https://api.example.com///'), 'https://api.example.com');
});

test('normalizeApiOrigin strips /v1 and /api/v1 suffixes', () => {
  assert.equal(normalizeApiOrigin('https://api.example.com/v1'), 'https://api.example.com');
  assert.equal(normalizeApiOrigin('https://api.example.com/api/v1'), 'https://api.example.com');
  assert.equal(normalizeApiOrigin('https://api.example.com/api'), 'https://api.example.com');
  assert.equal(normalizeApiOrigin('  https://api.example.com/api/v1/  '), 'https://api.example.com');
});

test('normalizeApiOrigin leaves non-version paths alone', () => {
  assert.equal(
    normalizeApiOrigin('https://api.example.com/tourism'),
    'https://api.example.com/tourism'
  );
});

test('apiUrl joins the origin and path with a single slash', () => {
  assert.equal(apiUrl('/v1/attractions'), `${DEFAULT_ORIGIN}/v1/attractions`);
  assert.equal(apiUrl('v1/attractions'), `${DEFAULT_ORIGIN}/v1/attractions`);
  assert.equal(apiUrl(''), DEFAULT_ORIGIN);
});

test('ApiError carries status and errorCode', () => {
  const error = new ApiError('Nope', 403, 'FORBIDDEN');
  assert.equal(error.name, 'ApiError');
  assert.equal(error.status, 403);
  assert.equal(error.errorCode, 'FORBIDDEN');
  assert.ok(error instanceof Error);
});

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('apiRequest returns the parsed JSON payload', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => jsonResponse({ status: 'success' }));

  const payload = await apiRequest('/v1/test');
  assert.deepEqual(payload, { status: 'success' });
});

test('apiRequest maps API errors onto ApiError', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    jsonResponse({ message: 'Invalid email', errorCode: 'VALIDATION_ERROR' }, 400)
  );

  await assert.rejects(
    () => apiRequest('/v1/auth/login', { method: 'POST', body: {} }),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.equal(error.message, 'Invalid email');
      return true;
    }
  );
});

test('apiRequest keeps structured API error details on ApiError', async (t) => {
  const details = {
    errors: [
      {
        row: 2,
        column: 'amountMinor',
        code: 'INVALID_AMOUNT',
        message: 'amountMinor must be a positive integer',
      },
    ],
    truncated: true,
  };

  t.mock.method(globalThis, 'fetch', async () =>
    jsonResponse(
      {
        message: 'Reconciliation CSV is invalid',
        errorCode: 'RECONCILIATION_CSV_INVALID',
        details,
      },
      400
    )
  );

  await assert.rejects(
    () => apiRequest('/v1/admin/reconciliation/imports/csv', { method: 'POST', body: {} }),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'RECONCILIATION_CSV_INVALID');
      assert.deepEqual(error.details, details);
      return true;
    }
  );
});

test('apiRequest falls back to a status message for non-JSON errors', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('nope', { status: 400 }));

  await assert.rejects(
    () => apiRequest('/v1/test'),
    (error) => {
      assert.equal(error.status, 400);
      assert.match(error.message, /400/);
      return true;
    }
  );
});

test('apiRequest reports network failures as NETWORK_ERROR', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('connection refused');
  });

  await assert.rejects(
    () => apiRequest('/v1/test'),
    (error) => {
      assert.equal(error.status, 0);
      assert.equal(error.errorCode, 'NETWORK_ERROR');
      return true;
    }
  );
});

test('apiRequest retries gateway errors before succeeding', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    return calls === 1
      ? new Response('bad gateway', { status: 502 })
      : jsonResponse({ status: 'success' });
  });

  const payload = await apiRequest('/v1/test');
  assert.deepEqual(payload, { status: 'success' });
  assert.equal(calls, 2);
});

test('apiRequest forwards FormData without setting a JSON content type', async (t) => {
  let seen;
  const body = new FormData();
  body.append('photo', new Blob(['image'], { type: 'image/png' }), 'me.png');

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = options;
    return jsonResponse({ status: 'success' });
  });

  await apiRequest('/v1/profiles/me', { method: 'PATCH', body });

  assert.equal(seen.body, body);
  assert.equal(seen.headers['Content-Type'], undefined);
});
