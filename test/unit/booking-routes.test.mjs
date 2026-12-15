import test from 'node:test';
import assert from 'node:assert/strict';

import bookingsHandler from '../../pages/api/bookings/index.js';
import bookingHandler from '../../pages/api/bookings/[bookingId]/index.js';
import cancelHandler from '../../pages/api/bookings/[bookingId]/cancel.js';
import adminActionHandler from '../../pages/api/admin/bookings/[bookingId]/[action].js';
import availabilityHandler from '../../pages/api/tours/[tourId]/availability.js';

process.env.NODE_ENV = 'test';

const TOUR_ID = '64b7a2f0f1a2b3c4d5e6f701';
const BOOKING_ID = '64b7a2f0f1a2b3c4d5e6f705';
const USER_ID = '64b7a2f0f1a2b3c4d5e6f703';
const OTHER_ID = '64b7a2f0f1a2b3c4d5e6f707';
const ADMIN_ID = '64b7a2f0f1a2b3c4d5e6f706';

const USER_COOKIE = `jwt=access-1; refresh=refresh-1; user=${encodeURIComponent(
  JSON.stringify({ id: USER_ID, username: 'tendai', email: 't@example.com', role: 'user' })
)}`;
const ADMIN_COOKIE = `jwt=access-2; refresh=refresh-2; user=${encodeURIComponent(
  JSON.stringify({ id: ADMIN_ID, username: 'admin', email: 'a@example.com', role: 'admin' })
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
  currency: 'USD',
  status: 'pending',
  paymentStatus: 'unpaid',
  holdExpiresAt: '2026-12-15T16:00:00.000Z',
  cancellationPolicy: { freeCancellationHours: 48, refundPercentage: 100 },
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
  method = 'GET',
  body,
  query = {},
  cookie = USER_COOKIE,
  origin = 'https://app.test',
  host = 'app.test',
} = {}) {
  return {
    method,
    body,
    query,
    headers: { origin, host, cookie },
    socket: {},
  };
}

function apiResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function bookingsPage(bookings = [], overrides = {}) {
  return {
    status: 'success',
    bookings: {
      results: bookings,
      page: 1,
      limit: 10,
      totalPages: 1,
      totalResults: bookings.length,
      ...overrides,
    },
  };
}

test('availability is loaded through the public BFF endpoint', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.ok(String(url).endsWith(`/v1/bookings/availability/${TOUR_ID}`));
    return apiResponse({
      status: 'success',
      availability: [
        {
          departureDate: '2027-02-01T00:00:00.000Z',
          capacity: 10,
          remaining: 4,
          booked: 6,
          currency: 'USD',
        },
      ],
    });
  });

  const res = mockRes();
  await availabilityHandler(makeReq({ query: { tourId: TOUR_ID } }), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.availability[0].remaining, 4);
});

test('availability rejects an invalid tour id before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });
  const res = mockRes();

  await availabilityHandler(makeReq({ query: { tourId: 'not-an-id' } }), res);

  assert.equal(res.statusCode, 400);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('the account booking list passes pagination and status filters', async (t) => {
  let seenUrl;
  let seenAuth;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seenUrl = String(url);
    seenAuth = options.headers.Authorization;
    return apiResponse(bookingsPage([BOOKING]));
  });

  const res = mockRes();
  await bookingsHandler(
    makeReq({ query: { status: 'pending', page: '2', limit: '5' } }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.bookings[0].id, BOOKING_ID);
  assert.match(seenUrl, /\/v1\/bookings\?page=2&limit=5&status=pending$/);
  assert.equal(seenAuth, 'Bearer access-1');
});

test('the admin queue enriches bookings with traveller details', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).includes('/v1/bookings?')) {
      return apiResponse(bookingsPage([{ ...BOOKING, user: USER_ID }]));
    }

    if (url.endsWith(`/v1/users/${USER_ID}`)) {
      return apiResponse({
        status: 'success',
        user: { id: USER_ID, username: 'tendai', email: 't@example.com', role: 'user' },
      });
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await bookingsHandler(
    makeReq({ query: { status: 'pending' }, cookie: ADMIN_COOKIE }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.bookings[0].user.username, 'tendai');
  assert.equal(res.body.bookings[0].user.email, 't@example.com');
});

test('an admin account list marked mine only shows that admin\'s bookings', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.ok(String(url).includes('/v1/bookings?'));
    return apiResponse(
      bookingsPage(
        [
          { ...BOOKING, id: 'own-booking', user: ADMIN_ID },
          { ...BOOKING, id: 'other-booking', user: OTHER_ID },
        ],
        { limit: 100 }
      )
    );
  });

  const res = mockRes();
  await bookingsHandler(
    makeReq({ query: { mine: '1' }, cookie: ADMIN_COOKIE }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(
    res.body.bookings.map((booking) => booking.id),
    ['own-booking']
  );
});

test('creating a booking validates input and forwards an idempotency key', async (t) => {
  let post;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('/v1/bookings') && options.method === 'POST') {
      post = options;
      return apiResponse({ status: 'success', booking: BOOKING }, 201);
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await bookingsHandler(
    makeReq({
      method: 'POST',
      body: {
        tour: TOUR_ID,
        departureDate: '2027-02-01',
        partySize: '2',
        notes: '  Window seats  ',
      },
    }),
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.booking.id, BOOKING_ID);
  assert.deepEqual(JSON.parse(post.body), {
    tour: TOUR_ID,
    departureDate: '2027-02-01',
    partySize: 2,
    notes: 'Window seats',
  });
  assert.match(post.headers['Idempotency-Key'], /^[0-9a-f-]{36}$/i);
});

test('invalid booking input and cross-origin requests stop before the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  const invalid = mockRes();
  await bookingsHandler(
    makeReq({
      method: 'POST',
      body: { tour: TOUR_ID, departureDate: '2027-02-30', partySize: 2 },
    }),
    invalid
  );
  assert.equal(invalid.statusCode, 400);

  const crossOrigin = mockRes();
  await bookingsHandler(
    makeReq({
      method: 'POST',
      origin: 'https://evil.test',
      body: {
        tour: TOUR_ID,
        departureDate: '2027-02-01',
        partySize: 2,
      },
    }),
    crossOrigin
  );
  assert.equal(crossOrigin.statusCode, 403);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('a sold-out booking maps the API error code', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      { message: 'Not enough places remain on this departure', errorCode: 'BOOKING_SOLD_OUT' },
      409
    )
  );

  const res = mockRes();
  await bookingsHandler(
    makeReq({
      method: 'POST',
      body: {
        tour: TOUR_ID,
        departureDate: '2027-02-01',
        partySize: 2,
      },
    }),
    res
  );

  assert.equal(res.statusCode, 409);
  assert.equal(res.body.errorCode, 'BOOKING_SOLD_OUT');
});

test('booking detail and cancellation use the signed-in session', async (t) => {
  let cancelCall;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith(`/v1/bookings/${BOOKING_ID}`) && options.method === 'GET') {
      return apiResponse({ status: 'success', booking: BOOKING });
    }

    if (
      url.endsWith(`/v1/bookings/${BOOKING_ID}/cancel`) &&
      options.method === 'POST'
    ) {
      cancelCall = options;
      return apiResponse({
        status: 'success',
        booking: { ...BOOKING, status: 'cancelled' },
      });
    }

    throw new Error(`unexpected request ${url}`);
  });

  const detail = mockRes();
  await bookingHandler(
    makeReq({ query: { bookingId: BOOKING_ID } }),
    detail
  );
  assert.equal(detail.statusCode, 200);
  assert.equal(detail.body.booking.id, BOOKING_ID);

  const cancelled = mockRes();
  await cancelHandler(
    makeReq({
      method: 'POST',
      query: { bookingId: BOOKING_ID },
      body: { reason: 'Plans changed' },
    }),
    cancelled
  );
  assert.equal(cancelled.statusCode, 200);
  assert.equal(cancelled.body.booking.status, 'cancelled');
  assert.deepEqual(JSON.parse(cancelCall.body), { reason: 'Plans changed' });
});

test('an overlong cancellation reason is rejected before the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });
  const res = mockRes();

  await cancelHandler(
    makeReq({
      method: 'POST',
      query: { bookingId: BOOKING_ID },
      body: { reason: 'x'.repeat(501) },
    }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('admin booking transitions forward through the BFF only for admins', async (t) => {
  let actionCall;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (
      url.endsWith(`/v1/bookings/${BOOKING_ID}/confirm`) &&
      options.method === 'POST'
    ) {
      actionCall = options;
      return apiResponse({
        status: 'success',
        booking: { ...BOOKING, status: 'confirmed' },
      });
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await adminActionHandler(
    makeReq({
      method: 'POST',
      query: { bookingId: BOOKING_ID, action: 'confirm' },
      cookie: ADMIN_COOKIE,
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.booking.status, 'confirmed');
  assert.equal(actionCall.method, 'POST');
});

test('non-admin booking transitions and unknown actions are refused', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  const nonAdmin = mockRes();
  await adminActionHandler(
    makeReq({
      method: 'POST',
      query: { bookingId: BOOKING_ID, action: 'complete' },
    }),
    nonAdmin
  );
  assert.equal(nonAdmin.statusCode, 403);

  const invalidAction = mockRes();
  await adminActionHandler(
    makeReq({
      method: 'POST',
      query: { bookingId: BOOKING_ID, action: 'delete' },
      cookie: ADMIN_COOKIE,
    }),
    invalidAction
  );
  assert.equal(invalidAction.statusCode, 400);
  assert.equal(fetchMock.mock.callCount(), 0);
});
