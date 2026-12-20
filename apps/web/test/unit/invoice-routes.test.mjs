import test from 'node:test';
import assert from 'node:assert/strict';

import invoicesHandler from '../../pages/api/account/invoices/index.js';
import invoiceHandler from '../../pages/api/account/invoices/[invoiceId]/index.js';
import shareLinksHandler from '../../pages/api/account/invoices/[invoiceId]/share-links/index.js';
import shareLinkHandler from '../../pages/api/account/invoices/[invoiceId]/share-links/[shareId].js';
import publicInvoiceHandler from '../../pages/api/public/invoices/[token].js';
import {
  INVOICE_STATUSES,
  buildPublicInvoicePath,
  buildPublicInvoiceUrl,
  createIdempotencyKey,
  formatInvoiceDate,
  invoiceStatusLabel,
  isValidShareToken,
  normalizeShareToken,
  readIdempotencyKeyHeader,
  redactPublicInvoice,
  shareLinkState,
  validateInvoiceListQuery,
  validateShareLinkInput,
} from '../../lib/invoices.js';

process.env.NODE_ENV = 'test';

const USER_ID = '64b7a2f0f1a2b3c4d5e6f703';
const INVOICE_ID = '64b7a2f0f1a2b3c4d5e6f731';
const SHARE_ID = '64b7a2f0f1a2b3c4d5e6f741';
const TOKEN = 'share-token-abc123';

const EMPTY_SESSION_COOKIE = `user=${encodeURIComponent(
  JSON.stringify({ id: USER_ID, username: 'tendai', role: 'user' })
)}`;

const USER_COOKIE = `jwt=access-1; refresh=refresh-1; user=${encodeURIComponent(
  JSON.stringify({
    id: USER_ID,
    username: 'tendai',
    email: 'tendai@example.com',
    role: 'user',
  })
)}`;

const INVOICE = {
  id: INVOICE_ID,
  invoiceNumber: 'INV-2027-0001',
  booking: '64b7a2f0f1a2b3c4d5e6f799',
  currency: 'USD',
  status: 'issued',
  subtotalMinor: 12000,
  discountMinor: 0,
  totalMinor: 12000,
  amountPaidMinor: 2000,
  creditedMinor: 0,
  balanceMinor: 10000,
  lines: [
    {
      description: 'Test tour',
      quantity: 2,
      unitAmountMinor: 6000,
      totalMinor: 12000,
      kind: 'tour',
    },
  ],
  billingName: 'Tendai Moyo',
  billingEmail: 'tendai@example.com',
  dueAt: '2027-01-15T00:00:00.000Z',
  issuedAt: '2026-12-15T00:00:00.000Z',
  paidAt: null,
  voidedAt: null,
  creditNotes: [],
};

const SHARE_LINK = {
  id: SHARE_ID,
  invoiceId: INVOICE_ID,
  expiresAt: '2027-01-14T00:00:00.000Z',
  revokedAt: null,
  createdAt: '2026-12-15T00:00:00.000Z',
  active: true,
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
    end(body) {
      this.body = body;
      return this;
    },
  };
}

function makeReq({
  method = 'GET',
  body,
  query = {},
  cookie = USER_COOKIE,
  origin = 'https://app.test',
  host = 'app.test',
  headers: extraHeaders = {},
} = {}) {
  return {
    method,
    body,
    query,
    headers: { origin, host, cookie, ...extraHeaders },
    socket: {},
  };
}

function apiResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function noContent() {
  return new Response(null, { status: 204 });
}

test('invoice list validators accept the API filters and reject anything else', () => {
  assert.deepEqual(validateInvoiceListQuery({}), {
    valid: true,
    errors: {},
    value: {},
  });

  const valid = validateInvoiceListQuery({
    status: 'paid',
    currency: 'ZiG',
    page: '2',
    limit: '100',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value, {
    status: 'paid',
    currency: 'ZiG',
    page: 2,
    limit: 100,
  });

  for (const status of INVOICE_STATUSES) {
    assert.equal(validateInvoiceListQuery({ status }).valid, true);
  }

  assert.equal(validateInvoiceListQuery({ status: 'draft' }).valid, false);
  assert.equal(validateInvoiceListQuery({ currency: 'EUR' }).valid, false);
  assert.equal(validateInvoiceListQuery({ page: '0' }).valid, false);
  assert.equal(validateInvoiceListQuery({ page: '1.5' }).valid, false);
  assert.equal(validateInvoiceListQuery({ limit: '0' }).valid, false);
  assert.equal(validateInvoiceListQuery({ limit: '101' }).valid, false);
  assert.equal(validateInvoiceListQuery({ limit: '1' }).valid, true);
});

test('validateShareLinkInput defaults to 30 days and accepts 1-90', () => {
  assert.deepEqual(validateShareLinkInput({}).value, { expiresInDays: 30 });
  assert.equal(validateShareLinkInput({}).valid, true);
  assert.equal(validateShareLinkInput({ expiresInDays: 1 }).value.expiresInDays, 1);
  assert.equal(validateShareLinkInput({ expiresInDays: 90 }).value.expiresInDays, 90);
  assert.equal(validateShareLinkInput({ expiresInDays: '30' }).value.expiresInDays, 30);
  assert.equal(validateShareLinkInput({ expiresInDays: 31.5 }).valid, false);
  assert.equal(validateShareLinkInput({ expiresInDays: 'thirty' }).valid, false);
  assert.equal(validateShareLinkInput(null).valid, false);
  assert.equal(validateShareLinkInput([]).valid, false);
});

test('share link expiry bounds are exclusive below 1 and above 90', () => {
  for (const expiresInDays of [0, -1, 91, 1000]) {
    const result = validateShareLinkInput({ expiresInDays });
    assert.equal(result.valid, false, `${expiresInDays} should be rejected`);
    assert.ok(result.errors.expiresInDays);
  }
});

test('share tokens are trimmed and bounded to 1-256 characters', () => {
  assert.equal(normalizeShareToken('  abc  '), 'abc');
  assert.equal(normalizeShareToken(''), '');
  assert.equal(isValidShareToken('abc'), true);
  assert.equal(isValidShareToken('a'.repeat(256)), true);
  assert.equal(isValidShareToken('a'.repeat(257)), false);
  assert.equal(isValidShareToken('   '), false);
  assert.equal(isValidShareToken(123), false);
  assert.equal(isValidShareToken(null), false);
});

test('shareLinkState prefers revoked over expired and respects the API active flag', () => {
  assert.equal(shareLinkState({ active: true, revokedAt: null }), 'active');
  assert.equal(shareLinkState({ active: false, revokedAt: null }), 'expired');
  assert.equal(
    shareLinkState({
      active: false,
      revokedAt: '2026-12-20T00:00:00.000Z',
    }),
    'revoked'
  );
  assert.equal(shareLinkState({ active: true, revokedAt: 'now' }), 'revoked');
  assert.equal(shareLinkState(null), 'expired');
});

test('the public invoice path is built from an origin and encodes the token', () => {
  assert.equal(buildPublicInvoicePath('abc'), '/invoice/abc');
  assert.equal(buildPublicInvoicePath('a/b c'), '/invoice/a%2Fb%20c');
  assert.equal(
    buildPublicInvoiceUrl('abc', 'https://app.test'),
    'https://app.test/invoice/abc'
  );
  assert.equal(
    buildPublicInvoiceUrl('abc', 'https://app.test///'),
    'https://app.test/invoice/abc'
  );
  assert.equal(buildPublicInvoiceUrl('abc', ''), '/invoice/abc');
});

test('idempotency keys are valid for the API middleware, with a fallback', () => {
  const generated = createIdempotencyKey();
  assert.match(generated, /^[A-Za-z0-9._:-]{8,128}$/);
  assert.notEqual(createIdempotencyKey(), generated);

  const fallback = createIdempotencyKey(null);
  assert.match(fallback, /^[A-Za-z0-9._:-]{8,128}$/);
});

test('readIdempotencyKeyHeader accepts only the API key format', () => {
  assert.deepEqual(readIdempotencyKeyHeader({}), {
    present: false,
    valid: true,
    value: '',
  });
  assert.deepEqual(
    readIdempotencyKeyHeader({ 'idempotency-key': 'idem-key-12345678' }),
    { present: true, valid: true, value: 'idem-key-12345678' }
  );
  assert.equal(
    readIdempotencyKeyHeader({ 'idempotency-key': 'short' }).valid,
    false
  );
  assert.equal(
    readIdempotencyKeyHeader({ 'idempotency-key': 'has a space' }).valid,
    false
  );
  assert.equal(
    readIdempotencyKeyHeader({ 'idempotency-key': 'a'.repeat(129) }).valid,
    false
  );
});

test('redactPublicInvoice strips the private travelling fields', () => {
  const redacted = redactPublicInvoice({
    ...INVOICE,
    id: 'secret-id',
    booking: 'secret-booking',
    billingEmail: 'secret@example.com',
  });

  assert.equal(redacted.id, undefined);
  assert.equal(redacted.booking, undefined);
  assert.equal(redacted.billingEmail, undefined);
  assert.equal(redacted.invoiceNumber, INVOICE.invoiceNumber);
  assert.equal(redacted.billingName, INVOICE.billingName);
  assert.equal(redactPublicInvoice(null), null);
});

test('invoice status labels and dates have safe fallbacks', () => {
  assert.equal(invoiceStatusLabel('partially_credited'), 'Partially credited');
  assert.equal(invoiceStatusLabel('void'), 'Void');
  assert.equal(invoiceStatusLabel('unknown'), 'unknown');
  assert.equal(formatInvoiceDate(null), '');
  assert.equal(formatInvoiceDate('not-a-date'), '');
  assert.ok(formatInvoiceDate('2026-12-15T00:00:00.000Z').length > 0);
});

test('GET /api/account/invoices forwards validated filters with auth and no-store', async (t) => {
  let seenUrl;
  let seenOptions;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seenUrl = String(url);
    seenOptions = options;

    return apiResponse({
      status: 'success',
      invoices: {
        results: [INVOICE],
        page: 2,
        limit: 10,
        totalPages: 3,
        totalResults: 22,
      },
    });
  });

  const res = mockRes();
  await invoicesHandler(
    makeReq({
      query: {
        status: 'paid',
        currency: 'ZiG',
        page: '2',
        limit: '10',
        ignored: 'value',
      },
    }),
    res
  );

  const url = new URL(seenUrl);
  assert.equal(url.pathname, '/v1/users/me/invoices');
  assert.equal(url.searchParams.get('status'), 'paid');
  assert.equal(url.searchParams.get('currency'), 'ZiG');
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');
  assert.equal(url.searchParams.has('ignored'), false);
  assert.equal(seenOptions.headers.Authorization, 'Bearer access-1');

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.invoices.results, [INVOICE]);
  assert.equal(res.body.invoices.totalResults, 22);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('GET /api/account/invoices rejects invalid filters before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  for (const query of [
    { status: 'draft' },
    { currency: 'EUR' },
    { page: '0' },
    { limit: '101' },
  ]) {
    const res = mockRes();
    await invoicesHandler(makeReq({ query }), res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.ok, false);
    assert.equal(res.headers['cache-control'], 'no-store');
  }

  assert.equal(fetchMock.mock.callCount(), 0);
});

test('GET /api/account/invoices returns 401 without a session', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called without tokens');
  });

  const res = mockRes();
  await invoicesHandler(makeReq({ cookie: EMPTY_SESSION_COOKIE }), res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.ok, false);
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('GET /api/account/invoices/:id returns the saved snapshot', async (t) => {
  let seenUrl;
  let seenOptions;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seenUrl = String(url);
    seenOptions = options;
    return apiResponse({ status: 'success', invoice: INVOICE });
  });

  const res = mockRes();
  await invoiceHandler(
    makeReq({ query: { invoiceId: INVOICE_ID } }),
    res
  );

  assert.equal(new URL(seenUrl).pathname, `/v1/users/me/invoices/${INVOICE_ID}`);
  assert.equal(seenOptions.method, 'GET');
  assert.equal(seenOptions.headers.Authorization, 'Bearer access-1');
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.invoice, INVOICE);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('GET /api/account/invoices/:id rejects an invalid id without calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  const res = mockRes();
  await invoiceHandler(makeReq({ query: { invoiceId: 'not-an-id' } }), res);

  assert.equal(res.statusCode, 400);
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('GET /api/account/invoices/:id maps INVOICE_NOT_FOUND to a friendly 404', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        status: 'error',
        message: 'Invoice not found',
        errorCode: 'INVOICE_NOT_FOUND',
      },
      404
    )
  );

  const res = mockRes();
  await invoiceHandler(makeReq({ query: { invoiceId: INVOICE_ID } }), res);

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.errorCode, 'INVOICE_NOT_FOUND');
  assert.match(res.body.message, /invoice/i);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('GET /api/account/invoices/:id/share-links lists metadata without tokens', async (t) => {
  let seenUrl;

  t.mock.method(globalThis, 'fetch', async (url) => {
    seenUrl = String(url);
    return apiResponse({ status: 'success', results: [SHARE_LINK] });
  });

  const res = mockRes();
  await shareLinksHandler(
    makeReq({ query: { invoiceId: INVOICE_ID } }),
    res
  );

  assert.equal(
    new URL(seenUrl).pathname,
    `/v1/users/me/invoices/${INVOICE_ID}/share-links`
  );
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.results, [SHARE_LINK]);
  assert.equal(res.body.results[0].token, undefined);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('POST share-links forwards expiresInDays and only the Idempotency-Key header', async (t) => {
  let seenUrl;
  let seenOptions;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seenUrl = String(url);
    seenOptions = options;

    return apiResponse(
      {
        status: 'success',
        shareLink: { ...SHARE_LINK, token: 'one-time-token-xyz' },
      },
      201
    );
  });

  const res = mockRes();
  await shareLinksHandler(
    makeReq({
      method: 'POST',
      query: { invoiceId: INVOICE_ID },
      body: { expiresInDays: 14, injected: 'ignored' },
      headers: {
        'idempotency-key': 'idem-key-12345678',
        'x-not-forwarded': 'should-not-travel',
      },
    }),
    res
  );

  assert.equal(
    new URL(seenUrl).pathname,
    `/v1/users/me/invoices/${INVOICE_ID}/share-links`
  );
  assert.equal(seenOptions.method, 'POST');
  assert.deepEqual(JSON.parse(seenOptions.body), { expiresInDays: 14 });
  assert.equal(seenOptions.headers['Idempotency-Key'], 'idem-key-12345678');
  assert.equal(seenOptions.headers['x-not-forwarded'], undefined);
  assert.equal(seenOptions.headers['X-Not-Forwarded'], undefined);
  assert.equal(seenOptions.headers.Authorization, 'Bearer access-1');

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.shareLink.token, 'one-time-token-xyz');
  assert.equal(res.body.shareLink.id, SHARE_ID);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('POST share-links defaults expiresInDays to 30 when the body omits it', async (t) => {
  let seenOptions;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seenOptions = options;
    return apiResponse(
      { status: 'success', shareLink: { ...SHARE_LINK, token: 't' } },
      201
    );
  });

  const res = mockRes();
  await shareLinksHandler(
    makeReq({
      method: 'POST',
      query: { invoiceId: INVOICE_ID },
      body: {},
      headers: { 'idempotency-key': 'idem-key-abcdefgh' },
    }),
    res
  );

  assert.equal(res.statusCode, 201);
  assert.deepEqual(JSON.parse(seenOptions.body), { expiresInDays: 30 });
});

test('POST share-links rejects bad expiry or bad idempotency keys before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  const badExpiry = mockRes();
  await shareLinksHandler(
    makeReq({
      method: 'POST',
      query: { invoiceId: INVOICE_ID },
      body: { expiresInDays: 91 },
      headers: { 'idempotency-key': 'idem-key-12345678' },
    }),
    badExpiry
  );
  assert.equal(badExpiry.statusCode, 400);
  assert.equal(badExpiry.headers['cache-control'], 'no-store');

  const badKey = mockRes();
  await shareLinksHandler(
    makeReq({
      method: 'POST',
      query: { invoiceId: INVOICE_ID },
      body: { expiresInDays: 14 },
      headers: { 'idempotency-key': 'short' },
    }),
    badKey
  );
  assert.equal(badKey.statusCode, 400);
  assert.equal(badKey.body.errorCode, 'IDEMPOTENCY_KEY_INVALID');

  assert.equal(fetchMock.mock.callCount(), 0);
});

test('POST share-links requires same-origin', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  const res = mockRes();
  await shareLinksHandler(
    makeReq({
      method: 'POST',
      query: { invoiceId: INVOICE_ID },
      body: { expiresInDays: 30 },
      origin: 'https://evil.test',
      headers: { 'idempotency-key': 'idem-key-12345678' },
    }),
    res
  );

  assert.equal(res.statusCode, 403);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('DELETE share-links/:shareId forwards the revoke and returns 204', async (t) => {
  let seenUrl;
  let seenOptions;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seenUrl = String(url);
    seenOptions = options;
    return noContent();
  });

  const res = mockRes();
  await shareLinkHandler(
    makeReq({
      method: 'DELETE',
      query: { invoiceId: INVOICE_ID, shareId: SHARE_ID },
    }),
    res
  );

  assert.equal(
    new URL(seenUrl).pathname,
    `/v1/users/me/invoices/${INVOICE_ID}/share-links/${SHARE_ID}`
  );
  assert.equal(seenOptions.method, 'DELETE');
  assert.equal(seenOptions.headers.Authorization, 'Bearer access-1');
  assert.equal(res.statusCode, 204);
  assert.equal(res.body, undefined);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('DELETE share-links/:shareId rejects cross-origin and invalid ids', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  const crossOrigin = mockRes();
  await shareLinkHandler(
    makeReq({
      method: 'DELETE',
      query: { invoiceId: INVOICE_ID, shareId: SHARE_ID },
      origin: 'https://evil.test',
    }),
    crossOrigin
  );
  assert.equal(crossOrigin.statusCode, 403);

  const invalid = mockRes();
  await shareLinkHandler(
    makeReq({
      method: 'DELETE',
      query: { invoiceId: INVOICE_ID, shareId: 'not-an-id' },
    }),
    invalid
  );
  assert.equal(invalid.statusCode, 400);

  assert.equal(fetchMock.mock.callCount(), 0);
});

test('DELETE share-links/:shareId maps INVOICE_SHARE_NOT_FOUND to 404', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        status: 'error',
        message: 'Invoice share link not found',
        errorCode: 'INVOICE_SHARE_NOT_FOUND',
      },
      404
    )
  );

  const res = mockRes();
  await shareLinkHandler(
    makeReq({
      method: 'DELETE',
      query: { invoiceId: INVOICE_ID, shareId: SHARE_ID },
    }),
    res
  );

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.errorCode, 'INVOICE_SHARE_NOT_FOUND');
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('GET /api/public/invoices/:token proxies without a session and returns a redacted invoice', async (t) => {
  let seenUrl;
  let seenOptions;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seenUrl = String(url);
    seenOptions = options;

    return apiResponse({
      status: 'success',
      // Simulate an API response that still (wrongly) carries private fields:
      // the BFF must strip them again.
      invoice: {
        ...INVOICE,
        id: 'should-be-removed',
        booking: 'should-be-removed',
        billingEmail: 'should-be-removed@example.com',
      },
      share: { expiresAt: '2027-01-14T00:00:00.000Z', extra: 'ignored' },
    });
  });

  const res = mockRes();
  await publicInvoiceHandler(
    makeReq({
      query: { token: `  ${TOKEN}  ` },
      cookie: '',
    }),
    res
  );

  assert.equal(new URL(seenUrl).pathname, `/v1/public/invoices/${TOKEN}`);
  assert.equal(seenOptions.headers.Authorization, undefined);
  assert.equal(seenOptions.headers.authorization, undefined);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.invoice.invoiceNumber, INVOICE.invoiceNumber);
  assert.equal(res.body.invoice.id, undefined);
  assert.equal(res.body.invoice.booking, undefined);
  assert.equal(res.body.invoice.billingEmail, undefined);
  assert.deepEqual(res.body.share, {
    expiresAt: '2027-01-14T00:00:00.000Z',
  });
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.headers['referrer-policy'], 'no-referrer');
});

test('GET /api/public/invoices/:token maps every 404 to the same friendly not-found', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        status: 'error',
        message: 'Invoice share link not found',
        errorCode: 'INVOICE_SHARE_NOT_FOUND',
      },
      404
    )
  );

  const res = mockRes();
  await publicInvoiceHandler(
    makeReq({ query: { token: TOKEN }, cookie: '' }),
    res
  );

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.errorCode, 'INVOICE_SHARE_NOT_FOUND');
  assert.match(res.body.message, /no longer available/i);
  assert.equal(JSON.stringify(res.body).includes(TOKEN), false);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.headers['referrer-policy'], 'no-referrer');
});

test('GET /api/public/invoices/:token validates the token before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  for (const query of [{}, { token: '   ' }, { token: 'a'.repeat(257) }]) {
    const res = mockRes();
    await publicInvoiceHandler(makeReq({ query, cookie: '' }), res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.equal(res.headers['referrer-policy'], 'no-referrer');
  }

  assert.equal(fetchMock.mock.callCount(), 0);
});

test('GET /api/public/invoices/:token rejects other methods but keeps the privacy headers', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  const res = mockRes();
  await publicInvoiceHandler(
    makeReq({ method: 'POST', query: { token: TOKEN }, cookie: '' }),
    res
  );

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'GET');
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.headers['referrer-policy'], 'no-referrer');
  assert.equal(fetchMock.mock.callCount(), 0);
});
