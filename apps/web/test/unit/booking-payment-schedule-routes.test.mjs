import test from 'node:test';
import assert from 'node:assert/strict';

import scheduleHandler from '../../pages/api/bookings/[bookingId]/payment-schedule.js';

process.env.NODE_ENV = 'test';

const BOOKING_ID = '64b7a2f0f1a2b3c4d5e6f705';
const USER_ID = '64b7a2f0f1a2b3c4d5e6f703';
const USER_COOKIE = `jwt=access-1; refresh=refresh-1; user=${encodeURIComponent(
  JSON.stringify({ id: USER_ID, username: 'tendai', email: 't@example.com', role: 'user' })
)}`;

const SCHEDULE = {
  id: '64b7a2f0f1a2b3c4d5e6f709',
  booking: BOOKING_ID,
  currency: 'USD',
  totalMinor: 15000,
  depositPercentage: 25,
  depositAmountMinor: 3750,
  depositPaidMinor: 3750,
  balanceAmountMinor: 11250,
  balancePaidMinor: 0,
  status: 'deposit_paid',
  depositDueAt: '2026-12-01T00:00:00.000Z',
  balanceDueAt: '2027-01-15T00:00:00.000Z',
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
  query = { bookingId: BOOKING_ID },
  cookie = USER_COOKIE,
} = {}) {
  return {
    method,
    query,
    body: undefined,
    headers: { origin: 'https://app.test', host: 'app.test', cookie },
    socket: {},
  };
}

function apiResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('GET payment-schedule returns the schedule for the signed-in traveller', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url: String(url), options });
    assert.ok(String(url).endsWith(`/v1/bookings/${BOOKING_ID}/payment-schedule`));
    assert.match(options.headers.Authorization, /^Bearer access-1$/);
    return apiResponse({ status: 'success', schedule: SCHEDULE });
  });

  const res = mockRes();
  await scheduleHandler(makeReq(), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.deepEqual(res.body.schedule, SCHEDULE);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(calls.length, 1);
});

test('GET payment-schedule returns a null schedule when none exists', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      { message: 'Deposit schedule not found', errorCode: 'DEPOSIT_SCHEDULE_NOT_FOUND' },
      404
    )
  );

  const res = mockRes();
  await scheduleHandler(makeReq(), res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { ok: true, schedule: null });
});

test('GET payment-schedule validates the booking id before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for an invalid id');
  });

  const res = mockRes();
  await scheduleHandler(makeReq({ query: { bookingId: 'not-an-id' } }), res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.ok, false);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('GET payment-schedule requires a session and does not call the API without tokens', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called without tokens');
  });

  const res = mockRes();
  await scheduleHandler(
    makeReq({ cookie: `user=${encodeURIComponent(JSON.stringify({ id: USER_ID }))}` }),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.ok, false);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('GET payment-schedule passes through a missing booking error', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({ message: 'Booking not found', errorCode: 'BOOKING_NOT_FOUND' }, 404)
  );

  const res = mockRes();
  await scheduleHandler(makeReq(), res);

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.errorCode, 'BOOKING_NOT_FOUND');
});

test('GET payment-schedule rejects unsupported methods', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called for POST');
  });

  const res = mockRes();
  await scheduleHandler(makeReq({ method: 'POST' }), res);

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'GET');
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('GET payment-schedule maps an unexpected API error to a safe 502', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse({ message: 'boom' }, 500)
  );

  const originalConsoleError = console.error;
  console.error = () => {};
  t.after(() => {
    console.error = originalConsoleError;
  });

  const res = mockRes();
  await scheduleHandler(makeReq(), res);

  assert.equal(res.statusCode, 502);
  assert.equal(res.body.ok, false);
});
