import test from 'node:test';
import assert from 'node:assert/strict';

import paymentsHandler from '../../pages/api/payments/index.js';
import paymentHandler from '../../pages/api/payments/[paymentId]/index.js';
import syncHandler from '../../pages/api/payments/[paymentId]/sync.js';
import cancelHandler from '../../pages/api/payments/[paymentId]/cancel.js';

process.env.NODE_ENV = 'test';

const BOOKING_ID = '64b7a2f0f1a2b3c4d5e6f705';
const PAYMENT_ID = '64b7a2f0f1a2b3c4d5e6f711';
const USER_ID = '64b7a2f0f1a2b3c4d5e6f703';
const USER_COOKIE = `jwt=access-1; refresh=refresh-1; user=${encodeURIComponent(
  JSON.stringify({ id: USER_ID, username: 'tendai', email: 't@example.com', role: 'user' })
)}`;

const PAYMENT = {
  id: PAYMENT_ID,
  reference: 'PAY-64B7A2F0F1A2',
  booking: BOOKING_ID,
  user: USER_ID,
  provider: 'paynow',
  method: 'paynow',
  currency: 'USD',
  amountMinor: 3750,
  status: 'requires_action',
  active: true,
  purpose: 'deposit',
  redirectUrl: 'https://paynow.example/checkout',
  pollUrl: 'https://paynow.example/poll',
  instructions: null,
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
  query = {},
  cookie = USER_COOKIE,
  body,
  headers = {},
} = {}) {
  return {
    method,
    query,
    body,
    headers: {
      origin: 'https://app.test',
      host: 'app.test',
      cookie,
      ...headers,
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

function bookingResponse() {
  return apiResponse({
    status: 'success',
    booking: { id: BOOKING_ID, user: USER_ID },
  });
}

function paymentsPage(payments = [PAYMENT]) {
  return apiResponse({
    status: 'success',
    payments: {
      results: payments,
      page: 1,
      limit: 10,
      totalPages: 1,
      totalResults: payments.length,
    },
  });
}

test('GET payments requires a valid booking query', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called without a booking');
  });
  const res = mockRes();

  await paymentsHandler(makeReq(), res);

  assert.equal(res.statusCode, 400);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('GET payments lists the signed-in traveller booking payments', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls.push(String(url));
    if (String(url).endsWith(`/v1/bookings/${BOOKING_ID}`)) {
      return bookingResponse();
    }
    if (String(url).includes(`/v1/payments?booking=${BOOKING_ID}`)) {
      return paymentsPage();
    }
    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await paymentsHandler(
    makeReq({ query: { booking: BOOKING_ID } }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.deepEqual(res.body.payments, [PAYMENT]);
  assert.equal(res.body.totalResults, 1);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.ok(
    calls.some((url) =>
      url.includes(`/v1/payments?booking=${BOOKING_ID}&sortBy=createdAt:desc&limit=10`)
    )
  );
});

test('GET payments requires a session', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called without tokens');
  });

  const res = mockRes();
  await paymentsHandler(
    makeReq({ query: { booking: BOOKING_ID }, cookie: '' }),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('POST payments validates the body before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for invalid input');
  });

  const res = mockRes();
  await paymentsHandler(
    makeReq({ method: 'POST', body: { booking: BOOKING_ID } }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.ok, false);
  assert.ok(res.body.errors.provider);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('POST payments enforces same-origin', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for a cross-origin request');
  });

  const res = mockRes();
  await paymentsHandler(
    makeReq({
      method: 'POST',
      body: { booking: BOOKING_ID, provider: 'paynow' },
      headers: { origin: 'https://evil.test' },
    }),
    res
  );

  assert.equal(res.statusCode, 403);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('POST payments checks ownership and creates a Paynow payment with an idempotency key', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    calls.push({ url: String(url), options });

    if (String(url).endsWith(`/v1/bookings/${BOOKING_ID}`)) {
      return bookingResponse();
    }
    if (String(url).endsWith('/v1/payments') && options.method === 'POST') {
      return apiResponse(
        { status: 'success', payment: PAYMENT, clientSecret: 'cs_test' },
        201
      );
    }
    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await paymentsHandler(
    makeReq({
      method: 'POST',
      body: {
        booking: BOOKING_ID,
        provider: 'paynow',
        method: 'paynow',
        returnUrl: 'https://app.test/account/bookings/64b7a2f0f1a2b3c4d5e6f705?checkout=return',
      },
      headers: { 'idempotency-key': 'payment-key-12345678' },
    }),
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.ok, true);
  assert.deepEqual(res.body.payment, PAYMENT);
  assert.equal(res.body.clientSecret, 'cs_test');

  const post = calls.find((call) => call.url.endsWith('/v1/payments'));
  assert.ok(post);
  assert.equal(post.options.headers['Idempotency-Key'], 'payment-key-12345678');
  assert.deepEqual(JSON.parse(post.options.body), {
    booking: BOOKING_ID,
    provider: 'paynow',
    method: 'paynow',
    returnUrl: 'https://app.test/account/bookings/64b7a2f0f1a2b3c4d5e6f705?checkout=return',
  });
});

test('POST payments rejects a malformed idempotency key', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for a malformed key');
  });

  const res = mockRes();
  await paymentsHandler(
    makeReq({
      method: 'POST',
      body: { booking: BOOKING_ID, provider: 'paynow' },
      headers: { 'idempotency-key': 'short' },
    }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.errorCode, 'IDEMPOTENCY_KEY_INVALID');
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('POST payments preserves a provider-not-configured 503', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    if (String(url).endsWith(`/v1/bookings/${BOOKING_ID}`)) {
      return bookingResponse();
    }
    if (String(url).endsWith('/v1/payments') && options.method === 'POST') {
      return apiResponse(
        { message: 'paynow is not configured', errorCode: 'PAYMENT_PROVIDER_NOT_CONFIGURED' },
        503
      );
    }
    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await paymentsHandler(
    makeReq({
      method: 'POST',
      body: { booking: BOOKING_ID, provider: 'paynow' },
    }),
    res
  );

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.errorCode, 'PAYMENT_PROVIDER_NOT_CONFIGURED');
});

test('GET payment loads an owned payment', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.ok(String(url).endsWith(`/v1/payments/${PAYMENT_ID}`));
    return apiResponse({ status: 'success', payment: PAYMENT });
  });

  const res = mockRes();
  await paymentHandler(
    makeReq({ query: { paymentId: PAYMENT_ID } }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.deepEqual(res.body.payment, PAYMENT);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('sync payment posts to the API and returns the updated payment', async (t) => {
  let call;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    call = { url: String(url), options };
    return apiResponse({
      status: 'success',
      payment: { ...PAYMENT, status: 'processing' },
    });
  });

  const res = mockRes();
  await syncHandler(
    makeReq({ method: 'POST', query: { paymentId: PAYMENT_ID } }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.payment.status, 'processing');
  assert.equal(call.options.method, 'POST');
  assert.ok(call.url.endsWith(`/v1/payments/${PAYMENT_ID}/sync`));
});

test('cancel payment posts to the API and returns the cancelled payment', async (t) => {
  let call;
  t.mock.method(globalThis, 'fetch', async (url) => {
    call = String(url);
    return apiResponse({
      status: 'success',
      payment: { ...PAYMENT, status: 'cancelled', active: false },
    });
  });

  const res = mockRes();
  await cancelHandler(
    makeReq({ method: 'POST', query: { paymentId: PAYMENT_ID } }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.payment.status, 'cancelled');
  assert.ok(call.endsWith(`/v1/payments/${PAYMENT_ID}/cancel`));
});

test('sync and cancel reject unsupported methods and invalid ids', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  const methodRes = mockRes();
  await syncHandler(
    makeReq({ method: 'GET', query: { paymentId: PAYMENT_ID } }),
    methodRes
  );
  assert.equal(methodRes.statusCode, 405);

  const idRes = mockRes();
  await cancelHandler(
    makeReq({ method: 'POST', query: { paymentId: 'nope' } }),
    idRes
  );
  assert.equal(idRes.statusCode, 400);
  assert.equal(fetchMock.mock.callCount(), 0);
});
