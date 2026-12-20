import test from 'node:test';
import assert from 'node:assert/strict';

import giftCardHandler from '../../pages/api/bookings/[bookingId]/gift-cards.js';

process.env.NODE_ENV = 'test';

const TOUR_ID = '64b7a2f0f1a2b3c4d5e6f701';
const BOOKING_ID = '64b7a2f0f1a2b3c4d5e6f705';
const USER_ID = '64b7a2f0f1a2b3c4d5e6f703';
const OTHER_ID = '64b7a2f0f1a2b3c4d5e6f707';

const USER_COOKIE = `jwt=access-1; refresh=refresh-1; user=${encodeURIComponent(
  JSON.stringify({
    id: USER_ID,
    username: 'tendai',
    email: 't@example.com',
    role: 'user',
  })
)}`;

const BOOKING = {
  id: BOOKING_ID,
  user: USER_ID,
  tour: {
    id: TOUR_ID,
    name: 'A test tour',
    slug: 'a-test-tour',
    currency: 'USD',
    price: 100,
    maxGroupSize: 10,
  },
  departureDate: '2027-02-01T00:00:00.000Z',
  partySize: 2,
  unitPriceMinor: 10000,
  totalPriceMinor: 20000,
  subtotalMinor: 20000,
  promoDiscountMinor: 0,
  giftCardCreditMinor: 0,
  amountDueMinor: 20000,
  paidAmountMinor: 0,
  currency: 'USD',
  status: 'pending',
  paymentStatus: 'unpaid',
  holdExpiresAt: '2026-12-15T16:00:00.000Z',
  cancellationPolicy: { freeCancellationHours: 48, refundPercentage: 100 },
};

const REDEEMED_BOOKING = {
  ...BOOKING,
  status: 'confirmed',
  paymentStatus: 'paid',
  giftCardCreditMinor: 20000,
  amountDueMinor: 0,
  paidAmountMinor: 0,
  fullyPaidAt: '2026-12-21T00:00:00.000Z',
  holdExpiresAt: null,
};

const GIFT_CARD = {
  id: '64b7a2f0f1a2b3c4d5e6f711',
  code: 'GIFT-ABCD-1234',
  status: 'depleted',
  currency: 'USD',
  balanceMinor: 0,
};

const TRANSACTION = {
  id: '64b7a2f0f1a2b3c4d5e6f713',
  type: 'redeem',
  amountMinor: 20000,
  balanceAfterMinor: 0,
  currency: 'USD',
};

const REDEEM_RESPONSE = {
  status: 'success',
  booking: REDEEMED_BOOKING,
  giftCard: GIFT_CARD,
  transaction: TRANSACTION,
};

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

function makeReq({
  method = 'POST',
  body,
  query = {},
  cookie = USER_COOKIE,
  origin = 'https://app.test',
  host = 'app.test',
  headers = {},
} = {}) {
  return {
    method,
    body,
    query,
    headers: { origin, host, cookie, ...headers },
    socket: {},
  };
}

function apiResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function ownedBookingGet() {
  return apiResponse({ status: 'success', booking: BOOKING });
}

test('an authenticated POST forwards the trimmed code and client idempotency key to the API', async (t) => {
  const calls = [];
  let postOptions;

  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const target = String(url);

    if (
      target.endsWith(`/v1/bookings/${BOOKING_ID}`) &&
      options.method === 'GET'
    ) {
      calls.push('get');
      return ownedBookingGet();
    }

    if (
      target.endsWith(`/v1/bookings/${BOOKING_ID}/gift-cards`) &&
      options.method === 'POST'
    ) {
      calls.push('post');
      postOptions = options;
      return apiResponse(REDEEM_RESPONSE);
    }

    throw new Error(`unexpected request ${options.method} ${target}`);
  });

  const res = mockRes();
  await giftCardHandler(
    makeReq({
      query: { bookingId: BOOKING_ID },
      body: {
        code: '  gift-abcd-1234  ',
        userId: OTHER_ID,
        amountMinor: 1,
      },
      headers: { 'Idempotency-Key': 'client-key-12345678' },
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(
    Object.keys(res.body).sort(),
    ['booking', 'giftCard', 'ok', 'transaction'].sort()
  );
  assert.equal(res.body.ok, true);
  assert.equal(res.body.booking.paymentStatus, 'paid');
  assert.equal(res.body.booking.amountDueMinor, 0);
  assert.equal(res.body.giftCard.code, 'GIFT-ABCD-1234');
  assert.equal(res.body.transaction.amountMinor, 20000);
  assert.equal(res.headers['cache-control'], 'no-store');

  assert.deepEqual(calls, ['get', 'post']);
  assert.deepEqual(JSON.parse(postOptions.body), { code: 'gift-abcd-1234' });
  assert.equal(postOptions.headers['Idempotency-Key'], 'client-key-12345678');
  assert.equal(postOptions.headers.Authorization, 'Bearer access-1');
});

test('a missing client idempotency key is replaced with a generated UUID', async (t) => {
  let postOptions;

  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const target = String(url);

    if (
      target.endsWith(`/v1/bookings/${BOOKING_ID}`) &&
      options.method === 'GET'
    ) {
      return ownedBookingGet();
    }

    if (
      target.endsWith(`/v1/bookings/${BOOKING_ID}/gift-cards`) &&
      options.method === 'POST'
    ) {
      postOptions = options;
      return apiResponse(REDEEM_RESPONSE);
    }

    throw new Error(`unexpected request ${options.method} ${target}`);
  });

  const res = mockRes();
  await giftCardHandler(
    makeReq({
      query: { bookingId: BOOKING_ID },
      body: { code: 'GIFT-ABCD-1234' },
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.match(
    postOptions.headers['Idempotency-Key'],
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  );
});

test('an unauthenticated request returns 401 without calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  const res = mockRes();
  await giftCardHandler(
    makeReq({
      query: { bookingId: BOOKING_ID },
      body: { code: 'GIFT-ABCD-1234' },
      cookie: '',
    }),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.message, 'Please sign in again.');
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test("another traveller's booking cannot be redeemed through the BFF", async (t) => {
  let giftCardCalled = false;

  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const target = String(url);

    if (
      target.endsWith(`/v1/bookings/${BOOKING_ID}`) &&
      options.method === 'GET'
    ) {
      return apiResponse({
        status: 'success',
        booking: { ...BOOKING, user: OTHER_ID },
      });
    }

    if (target.endsWith('/gift-cards')) giftCardCalled = true;
    throw new Error(`unexpected request ${options.method} ${target}`);
  });

  const res = mockRes();
  await giftCardHandler(
    makeReq({
      query: { bookingId: BOOKING_ID },
      body: { code: 'GIFT-ABCD-1234' },
    }),
    res
  );

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.errorCode, undefined);
  assert.equal(giftCardCalled, false);
});

test('invalid booking ids, codes, idempotency keys, origin and method stop before the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  const invalidBooking = mockRes();
  await giftCardHandler(
    makeReq({
      query: { bookingId: 'not-an-id' },
      body: { code: 'GIFT-ABCD-1234' },
    }),
    invalidBooking
  );
  assert.equal(invalidBooking.statusCode, 400);
  assert.equal(invalidBooking.headers['cache-control'], 'no-store');

  const missingCode = mockRes();
  await giftCardHandler(
    makeReq({ query: { bookingId: BOOKING_ID }, body: {} }),
    missingCode
  );
  assert.equal(missingCode.statusCode, 400);

  const shortCode = mockRes();
  await giftCardHandler(
    makeReq({ query: { bookingId: BOOKING_ID }, body: { code: ' ab ' } }),
    shortCode
  );
  assert.equal(shortCode.statusCode, 400);

  const longCode = mockRes();
  await giftCardHandler(
    makeReq({
      query: { bookingId: BOOKING_ID },
      body: { code: 'x'.repeat(81) },
    }),
    longCode
  );
  assert.equal(longCode.statusCode, 400);

  const badKey = mockRes();
  await giftCardHandler(
    makeReq({
      query: { bookingId: BOOKING_ID },
      body: { code: 'GIFT-ABCD-1234' },
      headers: { 'Idempotency-Key': 'bad key!' },
    }),
    badKey
  );
  assert.equal(badKey.statusCode, 400);
  assert.equal(badKey.body.errorCode, 'IDEMPOTENCY_KEY_INVALID');

  const crossOrigin = mockRes();
  await giftCardHandler(
    makeReq({
      query: { bookingId: BOOKING_ID },
      body: { code: 'GIFT-ABCD-1234' },
      origin: 'https://evil.test',
    }),
    crossOrigin
  );
  assert.equal(crossOrigin.statusCode, 403);

  const wrongMethod = mockRes();
  await giftCardHandler(
    makeReq({
      method: 'GET',
      query: { bookingId: BOOKING_ID },
      body: { code: 'GIFT-ABCD-1234' },
    }),
    wrongMethod
  );
  assert.equal(wrongMethod.statusCode, 405);
  assert.equal(wrongMethod.headers.allow, 'POST');

  assert.equal(fetchMock.mock.callCount(), 0);
});

test('unexpected redemption response shapes become a 502', async (t) => {
  const payloads = [
    { ...REDEEM_RESPONSE, giftCard: null },
    { ...REDEEM_RESPONSE, giftCard: { ...GIFT_CARD, balanceMinor: 'zero' } },
    { ...REDEEM_RESPONSE, transaction: { ...TRANSACTION, type: 'issue' } },
    { ...REDEEM_RESPONSE, transaction: { ...TRANSACTION, amountMinor: 0 } },
    {
      ...REDEEM_RESPONSE,
      booking: { ...REDEEMED_BOOKING, amountDueMinor: -1 },
    },
    (() => {
      const { giftCardCreditMinor, ...booking } = REDEEMED_BOOKING;
      return { ...REDEEM_RESPONSE, booking };
    })(),
    {
      ...REDEEM_RESPONSE,
      booking: { ...REDEEMED_BOOKING, id: '64b7a2f0f1a2b3c4d5e6f799' },
    },
  ];

  let upstreamPayload;
  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const target = String(url);

    if (
      target.endsWith(`/v1/bookings/${BOOKING_ID}`) &&
      options.method === 'GET'
    ) {
      return ownedBookingGet();
    }

    if (
      target.endsWith(`/v1/bookings/${BOOKING_ID}/gift-cards`) &&
      options.method === 'POST'
    ) {
      return apiResponse(upstreamPayload);
    }

    throw new Error(`unexpected request ${options.method} ${target}`);
  });

  for (const payload of payloads) {
    upstreamPayload = payload;
    const res = mockRes();
    await giftCardHandler(
      makeReq({
        query: { bookingId: BOOKING_ID },
        body: { code: 'GIFT-ABCD-1234' },
      }),
      res
    );

    assert.equal(res.statusCode, 502);
    assert.equal(res.body.ok, false);
    assert.equal(
      res.body.message,
      'We could not apply that gift card. Please try again.'
    );
    assert.equal('errorCode' in res.body, false);
    assert.equal(res.headers['cache-control'], 'no-store');
  }
});

test('upstream redemption error codes and statuses are preserved', async (t) => {
  const cases = [
    { status: 400, code: 'GIFT_CARD_NOT_FOUND' },
    { status: 400, code: 'GIFT_CARD_VOID' },
    { status: 400, code: 'GIFT_CARD_NOT_ACTIVE' },
    { status: 400, code: 'GIFT_CARD_EXPIRED' },
    { status: 400, code: 'GIFT_CARD_CURRENCY_MISMATCH' },
    { status: 400, code: 'GIFT_CARD_DEPLETED' },
    { status: 400, code: 'IDEMPOTENCY_KEY_INVALID' },
    { status: 400, code: 'VALIDATION_ERROR' },
    { status: 403, code: 'FORBIDDEN' },
    { status: 404, code: 'BOOKING_NOT_FOUND' },
    { status: 409, code: 'BOOKING_NOT_PAYABLE' },
    { status: 409, code: 'GIFT_CARD_BOOKING_NOT_ELIGIBLE' },
    { status: 409, code: 'GIFT_CARD_ACTIVE_PAYMENT' },
    { status: 409, code: 'BOOKING_ALREADY_PAID' },
    { status: 409, code: 'GIFT_CARD_BALANCE_CHANGED' },
    { status: 409, code: 'IDEMPOTENCY_KEY_REUSED' },
    { status: 409, code: 'IDEMPOTENCY_IN_PROGRESS' },
  ];

  let upstream;
  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const target = String(url);

    if (
      target.endsWith(`/v1/bookings/${BOOKING_ID}`) &&
      options.method === 'GET'
    ) {
      return ownedBookingGet();
    }

    if (
      target.endsWith(`/v1/bookings/${BOOKING_ID}/gift-cards`) &&
      options.method === 'POST'
    ) {
      return apiResponse(
        { message: 'Upstream message', errorCode: upstream.code },
        upstream.status
      );
    }

    throw new Error(`unexpected request ${options.method} ${target}`);
  });

  for (const item of cases) {
    upstream = item;
    const res = mockRes();
    await giftCardHandler(
      makeReq({
        query: { bookingId: BOOKING_ID },
        body: { code: 'GIFT-ABCD-1234' },
      }),
      res
    );

    assert.equal(res.statusCode, item.status, item.code);
    assert.equal(res.body.ok, false);
    assert.equal(res.body.errorCode, item.code);
    assert.equal(res.headers['cache-control'], 'no-store');
  }
});

test('a missing booking on the ownership check is reported as 404 without a redemption call', async (t) => {
  let giftCardCalled = false;

  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const target = String(url);

    if (
      target.endsWith(`/v1/bookings/${BOOKING_ID}`) &&
      options.method === 'GET'
    ) {
      return apiResponse(
        { message: 'Booking not found', errorCode: 'BOOKING_NOT_FOUND' },
        404
      );
    }

    if (target.endsWith('/gift-cards')) giftCardCalled = true;
    throw new Error(`unexpected request ${options.method} ${target}`);
  });

  const res = mockRes();
  await giftCardHandler(
    makeReq({
      query: { bookingId: BOOKING_ID },
      body: { code: 'GIFT-ABCD-1234' },
    }),
    res
  );

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.errorCode, 'BOOKING_NOT_FOUND');
  assert.equal(giftCardCalled, false);
});

test('a lost session during redemption keeps the idle-timeout code for sign-in', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const target = String(url);

    if (
      target.endsWith(`/v1/bookings/${BOOKING_ID}`) &&
      options.method === 'GET'
    ) {
      return ownedBookingGet();
    }

    if (
      target.endsWith(`/v1/bookings/${BOOKING_ID}/gift-cards`) &&
      options.method === 'POST'
    ) {
      return apiResponse(
        {
          message: 'Session expired due to inactivity',
          errorCode: 'SESSION_IDLE_TIMEOUT',
        },
        401
      );
    }

    if (target.endsWith('/v1/auth/refresh-tokens')) {
      return apiResponse(
        {
          message: 'Session expired due to inactivity',
          errorCode: 'SESSION_IDLE_TIMEOUT',
        },
        401
      );
    }

    throw new Error(`unexpected request ${options.method} ${target}`);
  });

  const res = mockRes();
  await giftCardHandler(
    makeReq({
      query: { bookingId: BOOKING_ID },
      body: { code: 'GIFT-ABCD-1234' },
    }),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.errorCode, 'SESSION_IDLE_TIMEOUT');
  assert.equal(res.body.message, 'Please sign in again.');
  assert.ok(res.headers['set-cookie']);
});
