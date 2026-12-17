import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import { searchAdmin } from '../../lib/search-server.js';

const USER_ID = 'a'.repeat(24);
const TOUR_ID = 'b'.repeat(24);
const DESTINATION_ID = 'c'.repeat(24);
const ATTRACTION_ID = 'd'.repeat(24);
const BOOKING_ID = 'e'.repeat(24);
const PAYMENT_ID = 'f'.repeat(24);
const PAYOUT_ID = '1'.repeat(24);
const REVIEW_ID = '2'.repeat(24);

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

function json(data) {
  return { ok: true, data };
}

const RECORDS = {
  users: [
    {
      id: USER_ID,
      username: 'tendai',
      email: 'tendai@example.com',
      role: 'guide',
      profile: { personal_info: { firstName: 'Tendai', lastName: 'Moyo' } },
    },
  ],
  bookings: [
    {
      id: BOOKING_ID,
      status: 'confirmed',
      paymentStatus: 'paid',
      user: USER_ID,
      tour: { id: TOUR_ID, name: 'Victoria Falls Safari' },
    },
  ],
  reviews: [
    {
      id: REVIEW_ID,
      review: 'The Victoria Falls walk was unforgettable',
      rating: 5,
      status: 'published',
      user: { id: USER_ID, username: 'tendai' },
      tour: TOUR_ID,
    },
  ],
  destinations: [
    {
      id: DESTINATION_ID,
      name: 'Harare',
      summary: 'Capital city of Zimbabwe',
      keywords: ['capital', 'city'],
    },
  ],
  attractions: [
    {
      id: ATTRACTION_ID,
      attractionName: 'Great Zimbabwe',
      category: 'History',
      destination: DESTINATION_ID,
    },
  ],
  tours: [
    {
      id: TOUR_ID,
      name: 'Victoria Falls Safari',
      category: 'Safari',
      difficulty: 'easy',
      attraction: ATTRACTION_ID,
    },
  ],
  payments: [
    {
      id: PAYMENT_ID,
      reference: 'PAY-1',
      user: USER_ID,
      booking: { id: BOOKING_ID, tour: TOUR_ID },
      provider: 'stripe',
      status: 'succeeded',
      amountMinor: 10000,
      currency: 'USD',
    },
  ],
  payouts: [
    {
      id: PAYOUT_ID,
      reference: 'PO-1',
      recipient: { id: USER_ID, username: 'tendai' },
      provider: 'manual',
      status: 'paid',
      amountMinor: 5000,
      currency: 'USD',
    },
  ],
};

function searchSession(overrides = {}) {
  return createSession((path) => {
    if (path.startsWith('/v1/users?')) {
      return overrides.users || json({ users: { results: RECORDS.users } });
    }
    if (path.startsWith('/v1/bookings?')) {
      return overrides.bookings || json({ bookings: { results: RECORDS.bookings } });
    }
    if (path.startsWith('/v1/reviews?')) {
      return overrides.reviews || json({ review: { results: RECORDS.reviews } });
    }
    if (path.startsWith('/v1/destinations?')) {
      return (
        overrides.destinations ||
        json({ destinations: { results: RECORDS.destinations } })
      );
    }
    if (path.startsWith('/v1/attractions?')) {
      return (
        overrides.attractions ||
        json({ attractions: { results: RECORDS.attractions } })
      );
    }
    if (path.startsWith('/v1/tours?')) {
      return overrides.tours || json({ tour: { results: RECORDS.tours } });
    }
    if (path.startsWith('/v1/payments?')) {
      return overrides.payments || json({ payments: { results: RECORDS.payments } });
    }
    if (path.startsWith('/v1/payouts?')) {
      return overrides.payouts || json({ payouts: { results: RECORDS.payouts } });
    }
    throw new Error(`Unexpected request: ${path}`);
  });
}

test('searchAdmin returns ranked groups across workspaces', async () => {
  const session = searchSession();
  const result = await searchAdmin(session, { q: 'victoria' });

  assert.equal(result.query, 'victoria');
  assert.ok(result.totalResults >= 2);
  const groupTypes = result.groups.map((group) => group.type);
  assert.ok(groupTypes.includes('booking'));
  assert.ok(groupTypes.includes('tour'));
  assert.ok(groupTypes.includes('review'));
  assert.ok(groupTypes.includes('payment'));
  assert.ok(!groupTypes.includes('user'));

  const tourGroup = result.groups.find((group) => group.type === 'tour');
  assert.equal(tourGroup.results[0].id, TOUR_ID);
  assert.equal(tourGroup.results[0].title, 'Victoria Falls Safari');
  assert.match(tourGroup.results[0].subtitle, /Safari/);

  assert.equal(session.calls.length, 8);
  for (const call of session.calls) {
    assert.match(call.path, /limit=100/);
  }
});

test('searchAdmin resolves related names from the fetched workspaces', async () => {
  const result = await searchAdmin(searchSession(), { q: 'tendai' });
  const types = result.groups.map((group) => group.type);

  assert.ok(types.includes('user'));
  assert.ok(types.includes('booking'));
  assert.ok(types.includes('review'));
  assert.ok(types.includes('payment'));
  assert.ok(types.includes('payout'));

  const bookingGroup = result.groups.find((group) => group.type === 'booking');
  assert.match(bookingGroup.results[0].subtitle, /Tendai Moyo/);
  const paymentGroup = result.groups.find((group) => group.type === 'payment');
  assert.match(paymentGroup.results[0].subtitle, /Tendai Moyo/);
});

test('searchAdmin tolerates partial workspace failures but fails when all fail', async () => {
  const partial = searchSession({
    users: null,
  });

  // Convert one override into a rejected request by replacing the handler
  // response with a thrown error for users only.
  const partialSession = createSession((path) => {
    if (path.startsWith('/v1/users?')) {
      return Promise.reject(
        new AdminBffError('Upstream unavailable', 502)
      );
    }
    return partial.request(path);
  });
  const partialResult = await searchAdmin(partialSession, { q: 'harare' });
  assert.ok(partialResult.groups.some((group) => group.type === 'destination'));

  const failing = createSession((path) => {
    throw new AdminBffError('Upstream unavailable', 502);
  });
  await assert.rejects(
    () => searchAdmin(failing, { q: 'harare' }),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('searchAdmin validates the query before fan-out', async () => {
  const session = createSession(() => json({}));

  await assert.rejects(
    () => searchAdmin(session, { q: 'a' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(session.calls.length, 0);
});
