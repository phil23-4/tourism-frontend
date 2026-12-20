import test from 'node:test';
import assert from 'node:assert/strict';

import productsHandler from '../../pages/api/gift-cards/products.js';
import createOrderHandler from '../../pages/api/gift-cards/orders/index.js';
import orderHandler from '../../pages/api/gift-cards/orders/[orderId].js';
import balanceHandler from '../../pages/api/gift-cards/balance.js';
import {
  GIFT_CARD_BALANCE_NOT_FOUND_MESSAGE,
  GIFT_CARD_ORDER_NOT_FOUND_MESSAGE,
  giftCardErrorMessage,
} from '../../lib/gift-cards.js';

process.env.NODE_ENV = 'test';

const ORDER_ID = '64b7a2f0f1a2b3c4d5e6f711';
const RECEIPT_TOKEN = 'receipt-token-abc123';
const IDEMPOTENCY_KEY = 'order-key-12345678';
const EXPIRES_AT = '2027-01-19T10:00:00.000Z';

const ORDER = {
  id: ORDER_ID,
  reference: 'GCO-6F711',
  status: 'pending_payment',
  amountMinor: 2500,
  currency: 'USD',
  provider: 'paynow',
  method: 'ecocash',
  purchaserName: 'Tendai Moyo',
  recipientName: 'Rudo Ncube',
  createdAt: '2026-12-20T10:00:00.000Z',
  paidAt: null,
  fulfilledAt: null,
  reversedMinor: 0,
  shortfallMinor: 0,
  reversedAt: null,
};

const CHECKOUT = {
  clientSecret: null,
  redirectUrl: 'https://paynow.example/checkout/abc',
  pollUrl: 'https://paynow.example/poll/abc',
  instructions: 'Approve the payment prompt on your phone.',
  authorizationCode: null,
  authorizationExpires: null,
};

const CARD = {
  code: 'GIFT-AAAA-BBBB-CCCC-DDDD-EEEE-FFFF-0000-1111',
  status: 'active',
  currency: 'USD',
  balanceMinor: 2500,
  expiresAt: '2027-12-20T10:00:00.000Z',
};

const BALANCE_CARD = {
  status: 'active',
  currency: 'USD',
  balanceMinor: 1900,
  expiresAt: '2027-12-20T10:00:00.000Z',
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
  query = {},
  headers = {},
  origin = 'https://app.test',
  host = 'app.test',
} = {}) {
  return {
    method,
    body,
    query,
    headers: { origin, host, ...headers },
    socket: {},
  };
}

function apiResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function createBody(overrides = {}) {
  return {
    productId: 'usd-25',
    provider: 'paynow',
    method: 'ecocash',
    phone: '+263 77 100 1001',
    purchaserName: 'Tendai Moyo',
    purchaserEmail: 'tendai@example.com',
    recipientName: 'Rudo Ncube',
    recipientEmail: 'rudo@example.com',
    ...overrides,
  };
}

function createSuccessPayload(overrides = {}) {
  return {
    status: 'success',
    order: ORDER,
    checkout: CHECKOUT,
    receiptToken: RECEIPT_TOKEN,
    receiptTokenExpiresAt: EXPIRES_AT,
    ...overrides,
  };
}

function callsOf(url, options) {
  return { url: String(url), options };
}

test('products proxy returns the server catalogue only, with no-store', async (t) => {
  let seen;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = callsOf(url, options);
    return apiResponse({
      status: 'success',
      products: [
        {
          id: 'usd-25',
          amountMinor: 2600,
          currency: 'USD',
          label: 'USD 26',
          providers: ['stripe'],
        },
        {
          id: 'zig-250',
          amountMinor: 25000,
          currency: 'ZiG',
          label: 'ZiG 250',
          providers: [],
        },
        {
          id: 'usd-50',
          amountMinor: 5000,
          currency: 'USD',
          label: 'USD 50',
          providers: ['paynow', 'not-a-provider'],
        },
        { id: 'bad-price', amountMinor: 1.5, currency: 'USD', providers: ['stripe'] },
      ],
    });
  });

  const res = mockRes();
  await productsHandler(makeReq(), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.deepEqual(
    res.body.products.map((product) => product.id),
    ['usd-25', 'usd-50']
  );
  assert.equal(res.body.products[0].amountMinor, 2600);
  assert.deepEqual(res.body.products[1].providers, ['paynow']);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.headers['referrer-policy'], 'no-referrer');

  assert.equal(seen.url, seen.url.trim());
  assert.ok(seen.url.endsWith('/v1/gift-cards/products'));
  assert.equal(seen.options.method, 'GET');
  assert.equal(seen.options.headers.Authorization, undefined);
});

test('products proxy maps an unexpected upstream failure to safe generic copy', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      { message: 'internal upstream detail that must not leak' },
      400
    )
  );

  const res = mockRes();
  await productsHandler(makeReq(), res);

  assert.equal(res.statusCode, 502);
  assert.equal(res.body.ok, false);
  assert.equal(
    JSON.stringify(res.body).includes('internal upstream detail'),
    false
  );
  assert.match(res.body.message, /gift-card options/i);
});

test('create forwards whitelisted fields and the Idempotency-Key, returning the receipt token', async (t) => {
  let seen;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = callsOf(url, options);
    return apiResponse(createSuccessPayload(), 201);
  });

  const res = mockRes();
  await createOrderHandler(
    makeReq({
      method: 'POST',
      body: {
        ...createBody(),
        amount: 1,
        amountMinor: 1,
        currency: 'ZAR',
        status: 'fulfilled',
        price: '0.01',
        reference: 'GCO-INJECTED',
        metadata: { internal: true },
      },
      headers: { 'idempotency-key': IDEMPOTENCY_KEY },
    }),
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.headers['referrer-policy'], 'no-referrer');
  assert.deepEqual(res.body, {
    ok: true,
    order: ORDER,
    checkout: CHECKOUT,
    receiptToken: RECEIPT_TOKEN,
    receiptTokenExpiresAt: EXPIRES_AT,
  });

  assert.ok(seen.url.endsWith('/v1/gift-cards/orders'));
  assert.equal(seen.options.method, 'POST');
  assert.equal(seen.options.headers['Idempotency-Key'], IDEMPOTENCY_KEY);
  assert.equal(seen.options.headers.Authorization, undefined);
  assert.equal(seen.options.headers['X-Gift-Card-Receipt-Token'], undefined);

  const forwarded = JSON.parse(seen.options.body);
  assert.deepEqual(forwarded, {
    productId: 'usd-25',
    provider: 'paynow',
    purchaserName: 'Tendai Moyo',
    purchaserEmail: 'tendai@example.com',
    method: 'ecocash',
    phone: '+263 77 100 1001',
    recipientName: 'Rudo Ncube',
    recipientEmail: 'rudo@example.com',
  });
  assert.deepEqual(Object.keys(forwarded).sort(), [
    'method',
    'phone',
    'productId',
    'provider',
    'purchaserEmail',
    'purchaserName',
    'recipientEmail',
    'recipientName',
  ]);
  for (const forbidden of ['amount', 'amountMinor', 'currency', 'status', 'price']) {
    assert.equal(forbidden in forwarded, false, forbidden);
  }
});

test('create returns 200 with replayed:true and the new receipt token on an idempotent replay', async (t) => {
  let seen;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = callsOf(url, options);
    return apiResponse(
      createSuccessPayload({
        order: { ...ORDER, status: 'paid' },
        receiptToken: 'brand-new-receipt-token',
        replayed: true,
      }),
      200
    );
  });

  const res = mockRes();
  await createOrderHandler(
    makeReq({
      method: 'POST',
      body: createBody(),
      headers: { 'idempotency-key': IDEMPOTENCY_KEY },
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.replayed, true);
  assert.equal(res.body.receiptToken, 'brand-new-receipt-token');
  assert.equal(res.body.order.status, 'paid');
  assert.equal(seen.options.headers['Idempotency-Key'], IDEMPOTENCY_KEY);
});

test('create generates a valid server-side Idempotency-Key when the client omits one', async (t) => {
  let seen;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = callsOf(url, options);
    return apiResponse(createSuccessPayload(), 201);
  });

  const res = mockRes();
  await createOrderHandler(
    makeReq({ method: 'POST', body: createBody({ provider: 'stripe', method: 'card', phone: '' }) }),
    res
  );

  assert.equal(res.statusCode, 201);
  const key = seen.options.headers['Idempotency-Key'];
  assert.match(key, /^[A-Za-z0-9._:-]{8,128}$/);
  const forwarded = JSON.parse(seen.options.body);
  assert.equal('phone' in forwarded, false);
});

test('create rejects invalid bodies before calling the API', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  const cases = [
    createBody({ productId: '' }),
    createBody({ provider: 'paypal' }),
    createBody({ method: 'card' }),
    createBody({ phone: '' }),
    createBody({ purchaserEmail: 'not-an-email' }),
    createBody({ purchaserName: '   ' }),
    createBody({ recipientEmail: 'nope' }),
    createBody({ phone: '1'.repeat(41) }),
  ];

  for (const body of cases) {
    const res = mockRes();
    await createOrderHandler(
      makeReq({
        method: 'POST',
        body,
        headers: { 'idempotency-key': IDEMPOTENCY_KEY },
      }),
      res
    );
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.ok, false);
    assert.ok(res.body.errors && Object.keys(res.body.errors).length > 0);
    assert.equal(res.headers['cache-control'], 'no-store');
  }

  assert.equal(calls, 0);
});

test('create rejects a malformed client Idempotency-Key before calling the API', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  for (const key of ['short', 'has space', 'bad/slash/key', 'a'.repeat(129)]) {
    const res = mockRes();
    await createOrderHandler(
      makeReq({
        method: 'POST',
        body: createBody(),
        headers: { 'idempotency-key': key },
      }),
      res
    );
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.errorCode, 'IDEMPOTENCY_KEY_INVALID');
    assert.equal(
      res.body.message,
      giftCardErrorMessage('IDEMPOTENCY_KEY_INVALID')
    );
  }

  assert.equal(calls, 0);
});

test('create maps known upstream error codes to safe envelopes and statuses', async (t) => {
  const cases = [
    [400, 'GIFT_CARD_PRODUCT_NOT_FOUND', 400],
    [400, 'PAYMENT_CURRENCY_UNSUPPORTED', 400],
    [400, 'PAYMENT_METHOD_UNSUPPORTED', 400],
    [400, 'PAYMENT_PHONE_REQUIRED', 400],
    [409, 'GIFT_CARD_ORDER_IDEMPOTENCY_CONFLICT', 409],
    [409, 'GIFT_CARD_ORDER_CONFLICT', 409],
    [400, 'IDEMPOTENCY_KEY_INVALID', 400],
    [400, 'PAYMENT_PROVIDER_ERROR', 502],
    [400, 'PAYMENT_PROVIDER_NOT_CONFIGURED', 503],
  ];

  let mockCalls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    const [, errorCode] = cases[mockCalls];
    mockCalls += 1;
    return apiResponse(
      {
        status: 'fail',
        errorCode,
        message: 'UPSTREAM_SECRET_DETAIL',
      },
      cases[mockCalls - 1][0]
    );
  });

  for (const [, errorCode, expectedStatus] of cases) {
    const res = mockRes();
    await createOrderHandler(
      makeReq({
        method: 'POST',
        body: createBody(),
        headers: { 'idempotency-key': IDEMPOTENCY_KEY },
      }),
      res
    );

    assert.equal(res.statusCode, expectedStatus, errorCode);
    assert.equal(res.body.ok, false);
    assert.equal(res.body.errorCode, errorCode);
    assert.equal(res.body.message, giftCardErrorMessage(errorCode));
    assert.equal(JSON.stringify(res.body).includes('UPSTREAM_SECRET_DETAIL'), false);
    assert.equal(res.headers['cache-control'], 'no-store');
  }

  assert.equal(mockCalls, cases.length);
});

test('create maps a genuine upstream 429 to RATE_LIMITED with Retry-After', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    return apiResponse(
      { status: 'fail', errorCode: 'RATE_LIMITED', message: 'rate limit secret' },
      429
    );
  });

  const res = mockRes();
  await createOrderHandler(
    makeReq({
      method: 'POST',
      body: createBody(),
      headers: { 'idempotency-key': IDEMPOTENCY_KEY },
    }),
    res
  );

  assert.equal(res.statusCode, 429);
  assert.equal(res.body.errorCode, 'RATE_LIMITED');
  assert.equal(res.body.message, giftCardErrorMessage('RATE_LIMITED'));
  assert.equal(res.headers['retry-after'], '30');
  assert.equal(JSON.stringify(res.body).includes('rate limit secret'), false);
  // apiRequest retries 429 (with the same Idempotency-Key) before reporting.
  assert.equal(calls, 3);
});

test('create maps an unknown upstream failure to a safe generic 502', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({ status: 'error', message: 'DB password leaked in message' }, 400)
  );

  const res = mockRes();
  await createOrderHandler(
    makeReq({
      method: 'POST',
      body: createBody(),
      headers: { 'idempotency-key': IDEMPOTENCY_KEY },
    }),
    res
  );

  assert.equal(res.statusCode, 502);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.errorCode, undefined);
  assert.equal(JSON.stringify(res.body).includes('DB password'), false);
  assert.match(res.body.message, /could not start your gift-card order/i);
});

test('order GET forwards the receipt token header and returns order + giftCard without echoing the token', async (t) => {
  let seen;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = callsOf(url, options);
    return apiResponse({
      status: 'success',
      order: { ...ORDER, status: 'fulfilled', paidAt: EXPIRES_AT, fulfilledAt: EXPIRES_AT },
      giftCard: CARD,
    });
  });

  const res = mockRes();
  await orderHandler(
    makeReq({
      query: { orderId: ORDER_ID },
      headers: { 'x-gift-card-receipt-token': RECEIPT_TOKEN },
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.headers['referrer-policy'], 'no-referrer');
  assert.equal(res.body.ok, true);
  assert.equal(res.body.order.id, ORDER_ID);
  assert.equal(res.body.order.status, 'fulfilled');
  assert.deepEqual(res.body.giftCard, CARD);
  assert.equal(JSON.stringify(res.body).includes(RECEIPT_TOKEN), false);
  for (const value of Object.values(res.headers)) {
    assert.equal(String(value).includes(RECEIPT_TOKEN), false);
  }

  assert.ok(seen.url.endsWith(`/v1/gift-cards/orders/${ORDER_ID}`));
  assert.equal(seen.options.method, 'GET');
  assert.equal(
    seen.options.headers['X-Gift-Card-Receipt-Token'],
    RECEIPT_TOKEN
  );
  assert.equal(seen.options.headers.Authorization, undefined);
});

test('order GET returns one uniform 404 for missing tokens, bad ids, bad tokens and unknown orders', async (t) => {
  const expected = {
    ok: false,
    errorCode: 'GIFT_CARD_ORDER_NOT_FOUND',
    message: GIFT_CARD_ORDER_NOT_FOUND_MESSAGE,
  };
  let fetchCalls = 0;

  t.mock.method(globalThis, 'fetch', async () => {
    fetchCalls += 1;
    if (fetchCalls === 1) {
      return apiResponse(
        { status: 'fail', errorCode: 'GIFT_CARD_ORDER_NOT_FOUND', message: 'order 1 missing' },
        404
      );
    }
    return apiResponse(
      { status: 'fail', errorCode: 'GIFT_CARD_ORDER_NOT_FOUND', message: 'a different message' },
      404
    );
  });

  const responses = [];

  // Missing receipt token header — no upstream call.
  let res = mockRes();
  await orderHandler(makeReq({ query: { orderId: ORDER_ID } }), res);
  responses.push(res);

  // Token from a query string is never accepted.
  res = mockRes();
  await orderHandler(
    makeReq({ query: { orderId: ORDER_ID, token: RECEIPT_TOKEN } }),
    res
  );
  responses.push(res);

  // Invalid order id shape — no upstream call.
  res = mockRes();
  await orderHandler(
    makeReq({
      query: { orderId: 'not-an-object-id' },
      headers: { 'x-gift-card-receipt-token': RECEIPT_TOKEN },
    }),
    res
  );
  responses.push(res);

  // Over-long receipt token — no upstream call.
  res = mockRes();
  await orderHandler(
    makeReq({
      query: { orderId: ORDER_ID },
      headers: { 'x-gift-card-receipt-token': 'x'.repeat(257) },
    }),
    res
  );
  responses.push(res);

  // Wrong token for a real order, twice with different upstream messages.
  for (let index = 0; index < 2; index += 1) {
    res = mockRes();
    await orderHandler(
      makeReq({
        query: { orderId: ORDER_ID },
        headers: { 'x-gift-card-receipt-token': 'wrong-token-value' },
      }),
      res
    );
    responses.push(res);
  }

  assert.equal(fetchCalls, 2);
  for (const response of responses) {
    assert.equal(response.statusCode, 404);
    assert.deepEqual(response.body, expected);
    assert.equal(response.headers['cache-control'], 'no-store');
    assert.equal(JSON.stringify(response.body).includes('wrong-token-value'), false);
  }
});

test('balance forwards only code + email and returns the card balance', async (t) => {
  let seen;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = callsOf(url, options);
    return apiResponse({ status: 'success', giftCard: BALANCE_CARD });
  });

  const res = mockRes();
  await balanceHandler(
    makeReq({
      method: 'POST',
      body: {
        code: '  gift-abcd-efgh  ',
        email: '  Purchaser@Example.com ',
        amount: 1,
        balanceMinor: 999999,
        status: 'active',
        currency: 'ZAR',
      },
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.headers['referrer-policy'], 'no-referrer');
  assert.deepEqual(res.body, { ok: true, giftCard: BALANCE_CARD });

  assert.ok(seen.url.endsWith('/v1/gift-cards/balance'));
  assert.equal(seen.options.method, 'POST');
  assert.equal(seen.options.headers.Authorization, undefined);
  const forwarded = JSON.parse(seen.options.body);
  assert.deepEqual(forwarded, {
    code: 'GIFT-ABCD-EFGH',
    email: 'purchaser@example.com',
  });
  assert.deepEqual(Object.keys(forwarded).sort(), ['code', 'email']);
});

test('balance 404 is always the same body, whatever the upstream message', async (t) => {
  const messages = [
    'Gift card was not found',
    'Wrong email for this card',
    'Code unknown',
  ];
  let index = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    const message = messages[index];
    index += 1;
    return apiResponse(
      { status: 'fail', errorCode: 'GIFT_CARD_NOT_FOUND', message },
      404
    );
  });

  const expected = {
    ok: false,
    errorCode: 'GIFT_CARD_NOT_FOUND',
    message: GIFT_CARD_BALANCE_NOT_FOUND_MESSAGE,
  };

  for (let attempt = 0; attempt < messages.length; attempt += 1) {
    const res = mockRes();
    await balanceHandler(
      makeReq({
        method: 'POST',
        body: { code: 'GIFT-ABCD-EFGH', email: 'someone@example.com' },
      }),
      res
    );
    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, expected);
  }

  assert.equal(index, messages.length);
});

test('balance rejects invalid input before calling the API', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  const cases = [
    { code: 'abc', email: 'a@b.co' },
    { code: 'a'.repeat(81), email: 'a@b.co' },
    { code: 'GIFT-ABCD', email: '' },
    { code: 'GIFT-ABCD', email: 'not-an-email' },
  ];

  for (const body of cases) {
    const res = mockRes();
    await balanceHandler(makeReq({ method: 'POST', body }), res);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.ok, false);
    assert.ok(res.body.errors && Object.keys(res.body.errors).length > 0);
    assert.equal(res.headers['cache-control'], 'no-store');
  }

  assert.equal(calls, 0);
});

test('all gift-card BFF routes refuse cross-origin requests before any API call', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  const requests = [
    [productsHandler, makeReq({ origin: 'https://evil.test' })],
    [
      createOrderHandler,
      makeReq({
        method: 'POST',
        origin: 'https://evil.test',
        body: createBody(),
        headers: { 'idempotency-key': IDEMPOTENCY_KEY },
      }),
    ],
    [
      orderHandler,
      makeReq({
        origin: 'https://evil.test',
        query: { orderId: ORDER_ID },
        headers: { 'x-gift-card-receipt-token': RECEIPT_TOKEN },
      }),
    ],
    [
      balanceHandler,
      makeReq({
        method: 'POST',
        origin: 'https://evil.test',
        body: { code: 'GIFT-ABCD', email: 'a@b.co' },
      }),
    ],
  ];

  for (const [handler, request] of requests) {
    const res = mockRes();
    await handler(request, res);
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.ok, false);
    assert.match(res.body.message, /cross-origin/i);
    assert.equal(res.headers['cache-control'], 'no-store');
  }

  assert.equal(calls, 0);
});

test('method guards return 405 and never call the API', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  const res = mockRes();
  await createOrderHandler(makeReq({ method: 'GET' }), res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'POST');

  const balanceRes = mockRes();
  await balanceHandler(makeReq({ method: 'GET' }), balanceRes);
  assert.equal(balanceRes.statusCode, 405);
  assert.equal(balanceRes.headers.allow, 'POST');

  assert.equal(calls, 0);
});

test('handlers never log the receipt token or Idempotency-Key', async (t) => {
  const original = {
    log: console.log,
    warn: console.warn,
    error: console.error,
    info: console.info,
    debug: console.debug,
  };
  const logged = [];
  for (const level of Object.keys(original)) {
    console[level] = (...args) => logged.push([level, ...args]);
  }

  try {
    let responseIndex = 0;
    t.mock.method(globalThis, 'fetch', async () => {
      responseIndex += 1;
      if (responseIndex === 1) {
        return apiResponse(createSuccessPayload(), 201);
      }
      return apiResponse(
        { status: 'fail', errorCode: 'GIFT_CARD_ORDER_NOT_FOUND', message: 'secret detail' },
        404
      );
    });

    let res = mockRes();
    await createOrderHandler(
      makeReq({
        method: 'POST',
        body: createBody(),
        headers: { 'idempotency-key': IDEMPOTENCY_KEY },
      }),
      res
    );
    assert.equal(res.statusCode, 201);

    res = mockRes();
    await orderHandler(
      makeReq({
        query: { orderId: ORDER_ID },
        headers: { 'x-gift-card-receipt-token': RECEIPT_TOKEN },
      }),
      res
    );
    assert.equal(res.statusCode, 404);
  } finally {
    for (const level of Object.keys(original)) {
      console[level] = original[level];
    }
  }

  assert.deepEqual(logged, []);
});
