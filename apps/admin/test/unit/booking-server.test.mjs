import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  getAdminBooking,
  listAdminBookings,
  runAdminBookingAction,
} from '../../lib/booking-server.js';

const BOOKING_ID = '1'.repeat(24);
const OTHER_BOOKING_ID = '4'.repeat(24);
const USER_ID = '2'.repeat(24);
const TOUR_ID = '3'.repeat(24);

const BOOKING = {
  id: BOOKING_ID,
  user: USER_ID,
  tour: { id: TOUR_ID, name: 'Victoria Falls', slug: 'victoria-falls' },
  status: 'pending',
  paymentStatus: 'unpaid',
  departureDate: '2026-12-20T00:00:00.000Z',
  partySize: 2,
  totalPriceMinor: 10000,
  currency: 'USD',
};

function createSession(handler) {
  const calls = [];

  return {
    calls,
    async request(path, options) {
      calls.push({ path, options });
      return handler(path, options);
    },
  };
}

test('listAdminBookings forwards validated filters and enriches traveller names', async () => {
  const session = createSession((path) => {
    if (path.startsWith('/v1/bookings?')) {
      return {
        ok: true,
        data: {
          bookings: {
            results: [
              { ...BOOKING },
              { ...BOOKING, id: OTHER_BOOKING_ID },
            ],
            page: 2,
            limit: 10,
            totalPages: 3,
            totalResults: 22,
          },
        },
      };
    }

    if (path === `/v1/users/${USER_ID}`) {
      return {
        ok: true,
        data: {
          user: {
            id: USER_ID,
            username: 'Tendai',
            email: 'tendai@example.com',
            profile: { personal_info: { firstName: 'Tendai' } },
          },
        },
      };
    }

    throw new Error(`Unexpected request: ${path}`);
  });

  const result = await listAdminBookings(session, {
    status: 'pending',
    paymentStatus: 'unpaid',
    tour: TOUR_ID,
    from: '2026-12-01',
    to: '2026-12-31',
    sortBy: 'departureDate:asc',
    page: '2',
    limit: '10',
  });

  const firstCall = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(firstCall.pathname, '/v1/bookings');
  assert.equal(firstCall.searchParams.get('status'), 'pending');
  assert.equal(firstCall.searchParams.get('paymentStatus'), 'unpaid');
  assert.equal(firstCall.searchParams.get('tour'), TOUR_ID);
  assert.equal(firstCall.searchParams.get('from'), '2026-12-01T00:00:00.000Z');
  assert.equal(firstCall.searchParams.get('to'), '2026-12-31T23:59:59.999Z');
  assert.equal(firstCall.searchParams.get('sortBy'), 'departureDate:asc');
  assert.equal(firstCall.searchParams.get('page'), '2');
  assert.equal(firstCall.searchParams.get('limit'), '10');

  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 22);
  assert.equal(result.bookings.length, 2);
  assert.equal(result.bookings[0].user.username, 'Tendai');
  assert.equal(result.bookings[0].user.email, 'tendai@example.com');
  assert.equal(result.bookings[0].user.profile, undefined);

  const userCalls = session.calls.filter((call) =>
    call.path.startsWith('/v1/users/')
  );
  assert.equal(userCalls.length, 1);
});

test('listAdminBookings rejects invalid queries before calling the API', async () => {
  let called = false;
  const session = createSession(() => {
    called = true;
    return { ok: true, data: {} };
  });

  await assert.rejects(
    () => listAdminBookings(session, { status: 'mystery' }),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.ok(error.errors.status);
      return true;
    }
  );

  assert.equal(called, false);
});

test('listAdminBookings tolerates missing traveller lookups', async () => {
  const session = createSession((path) => {
    if (path.startsWith('/v1/bookings?')) {
      return {
        ok: true,
        data: {
          bookings: {
            results: [{ ...BOOKING }],
            page: 1,
            limit: 10,
            totalPages: 1,
            totalResults: 1,
          },
        },
      };
    }

    throw Object.assign(new Error('User not found'), { status: 404 });
  });

  const result = await listAdminBookings(session, {});
  assert.equal(result.bookings[0].user, USER_ID);
});

test('listAdminBookings propagates a lost admin session during enrichment', async () => {
  const session = createSession((path) => {
    if (path.startsWith('/v1/bookings?')) {
      return {
        ok: true,
        data: {
          bookings: {
            results: [{ ...BOOKING }],
            page: 1,
            limit: 10,
            totalPages: 1,
            totalResults: 1,
          },
        },
      };
    }

    return { ok: false, unauthorized: true };
  });

  await assert.rejects(
    () => listAdminBookings(session, {}),
    (error) => error instanceof AdminBffError && error.status === 401
  );
});

test('listAdminBookings rejects an unexpected API response', async () => {
  const session = createSession(() => ({ ok: true, data: { bookings: null } }));

  await assert.rejects(
    () => listAdminBookings(session, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('getAdminBooking validates the id and returns the booking', async () => {
  const invalid = createSession(() => ({ ok: true, data: {} }));

  await assert.rejects(
    () => getAdminBooking(invalid, 'not-an-id'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);

  const missing = createSession(() => ({ ok: true, data: {} }));
  await assert.rejects(
    () => getAdminBooking(missing, BOOKING_ID),
    (error) => error instanceof AdminBffError && error.status === 404
  );

  const session = createSession((path) => {
    assert.equal(path, `/v1/bookings/${BOOKING_ID}`);
    return { ok: true, data: { booking: BOOKING } };
  });

  const booking = await getAdminBooking(session, BOOKING_ID);
  assert.equal(booking.id, BOOKING_ID);
});

test('runAdminBookingAction maps actions and cancellation reasons', async () => {
  const invalidAction = createSession(() => ({ ok: true, data: {} }));
  await assert.rejects(
    () => runAdminBookingAction(invalidAction, BOOKING_ID, 'refund'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalidAction.calls.length, 0);

  const invalidId = createSession(() => ({ ok: true, data: {} }));
  await assert.rejects(
    () => runAdminBookingAction(invalidId, 'not-an-id', 'confirm'),
    (error) => error instanceof AdminBffError && error.status === 400
  );

  const longReason = createSession(() => ({ ok: true, data: {} }));
  await assert.rejects(
    () => runAdminBookingAction(longReason, BOOKING_ID, 'cancel', {
      reason: 'x'.repeat(501),
    }),
    (error) => error instanceof AdminBffError && error.status === 400
  );

  const confirmSession = createSession((path, options) => {
    assert.equal(path, `/v1/bookings/${BOOKING_ID}/confirm`);
    assert.equal(options.method, 'POST');
    assert.equal(options.body, undefined);
    return { ok: true, data: { booking: { ...BOOKING, status: 'confirmed' } } };
  });
  const confirmed = await runAdminBookingAction(
    confirmSession,
    BOOKING_ID,
    'confirm'
  );
  assert.equal(confirmed.status, 'confirmed');

  const defaultReasonSession = createSession((path, options) => {
    assert.equal(path, `/v1/bookings/${BOOKING_ID}/cancel`);
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, {
      reason: 'Cancelled by an administrator',
    });
    return { ok: true, data: { booking: { ...BOOKING, status: 'cancelled' } } };
  });
  const cancelled = await runAdminBookingAction(
    defaultReasonSession,
    BOOKING_ID,
    'cancel'
  );
  assert.equal(cancelled.status, 'cancelled');

  const customReasonSession = createSession((path, options) => {
    assert.equal(path, `/v1/bookings/${BOOKING_ID}/no-show`);
    assert.equal(options.body, undefined);
    return { ok: true, data: { booking: { ...BOOKING, status: 'no-show' } } };
  });
  const noShow = await runAdminBookingAction(
    customReasonSession,
    BOOKING_ID,
    'no-show'
  );
  assert.equal(noShow.status, 'no-show');

  const reasonSession = createSession((path, options) => {
    assert.equal(path, `/v1/bookings/${BOOKING_ID}/cancel`);
    assert.deepEqual(options.body, { reason: 'Duplicate request' });
    return { ok: true, data: { booking: { ...BOOKING, status: 'cancelled' } } };
  });
  await runAdminBookingAction(reasonSession, BOOKING_ID, 'cancel', {
    reason: '  Duplicate request  ',
  });
});

test('runAdminBookingAction rejects an unexpected API response', async () => {
  const session = createSession(() => ({ ok: true, data: {} }));

  await assert.rejects(
    () => runAdminBookingAction(session, BOOKING_ID, 'complete'),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});
