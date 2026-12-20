import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  createAdminDepositSchedule,
  getAdminDepositSchedule,
  listAdminDepositSchedules,
} from '../../lib/deposit-schedules-server.js';

const BOOKING_ID = 'b'.repeat(24);
const SCHEDULE_ID = 'a'.repeat(24);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SCHEDULE = {
  _id: SCHEDULE_ID,
  booking: {
    _id: BOOKING_ID,
    status: 'confirmed',
    paymentStatus: 'unpaid',
    totalPriceMinor: 10000,
    departureDate: '2027-02-01T00:00:00.000Z',
  },
  user: 'c'.repeat(24),
  currency: 'USD',
  totalMinor: 10000,
  depositPercentage: 30,
  depositAmountMinor: 3000,
  depositPaidMinor: 0,
  balanceAmountMinor: 7000,
  balancePaidMinor: 0,
  depositDueAt: '2027-01-01T00:00:00.000Z',
  balanceDueAt: '2027-01-25T00:00:00.000Z',
  status: 'pending_deposit',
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

function json(data) {
  return { ok: true, data };
}

function listEnvelope(overrides = {}) {
  return {
    status: 'success',
    schedules: {
      results: [SCHEDULE],
      page: 2,
      limit: 10,
      totalPages: 3,
      totalResults: 21,
      ...overrides,
    },
  };
}

test('listAdminDepositSchedules maps filters and normalises the list envelope', async () => {
  const session = createSession(() =>
    json(listEnvelope({ page: '2', limit: '10' }))
  );

  const result = await listAdminDepositSchedules(session, {
    status: 'deposit_paid',
    booking: BOOKING_ID,
    dueBefore: '2027-01-15',
    page: '2',
    limit: '10',
  });

  assert.equal(session.calls.length, 1);
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/admin/deposit-schedules');
  assert.equal(url.searchParams.get('status'), 'deposit_paid');
  assert.equal(url.searchParams.get('booking'), BOOKING_ID);
  assert.equal(url.searchParams.get('dueBefore'), '2027-01-15T23:59:59.999Z');
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');
  assert.deepEqual(session.calls[0].options, {});

  assert.equal(result.schedules.length, 1);
  assert.equal(result.schedules[0].id, SCHEDULE_ID);
  assert.equal(result.schedules[0].booking.id, BOOKING_ID);
  assert.equal('_id' in result.schedules[0], false);
  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);
});

test('listAdminDepositSchedules sends defaults and omits empty filters', async () => {
  const session = createSession(() => json(listEnvelope({ page: 1, totalPages: 1 })));

  const result = await listAdminDepositSchedules(session, {});
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.searchParams.get('page'), '1');
  assert.equal(url.searchParams.get('limit'), '10');
  assert.equal(url.searchParams.has('status'), false);
  assert.equal(url.searchParams.has('booking'), false);
  assert.equal(url.searchParams.has('dueBefore'), false);
  assert.equal(result.page, 1);
  assert.equal(result.totalPages, 1);
});

test('listAdminDepositSchedules rejects invalid query input before calling the API', async () => {
  const cases = [
    [{ status: 'paid' }, 'status'],
    [{ booking: 'nope' }, 'booking'],
    [{ dueBefore: 'not-a-date' }, 'dueBefore'],
    [{ page: '0' }, 'page'],
    [{ limit: '101' }, 'limit'],
  ];

  for (const [input, field] of cases) {
    const session = createSession(() => {
      throw new Error('The session must not be called for invalid input');
    });

    await assert.rejects(listAdminDepositSchedules(session, input), (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors[field], `expected a ${field} error`);
      return true;
    });
    assert.equal(session.calls.length, 0);
  }
});

test('listAdminDepositSchedules rejects malformed API envelopes with 502', async () => {
  for (const body of [
    {},
    { status: 'success' },
    { status: 'success', schedules: null },
    { status: 'success', schedules: [] },
    { status: 'success', schedules: { page: 1, limit: 10 } },
  ]) {
    const session = createSession(() => json(body));

    await assert.rejects(listAdminDepositSchedules(session, {}), (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 502);
      assert.match(error.message, /unexpected deposit schedule list response/i);
      return true;
    });
  }
});

test('getAdminDepositSchedule returns the normalised schedule entity', async () => {
  const session = createSession((path) => {
    assert.equal(path, `/v1/admin/deposit-schedules/${SCHEDULE_ID}`);
    return json({ status: 'success', schedule: SCHEDULE });
  });

  const schedule = await getAdminDepositSchedule(session, SCHEDULE_ID);

  assert.equal(session.calls.length, 1);
  assert.deepEqual(session.calls[0].options, {});
  assert.equal(schedule.id, SCHEDULE_ID);
  assert.equal(schedule.booking.id, BOOKING_ID);
  assert.equal(schedule.booking.status, 'confirmed');
  assert.equal('_id' in schedule, false);
});

test('getAdminDepositSchedule validates the schedule id before calling the API', async () => {
  for (const scheduleId of [
    undefined,
    null,
    '',
    'nope',
    'a'.repeat(23),
    'g'.repeat(24),
    [SCHEDULE_ID],
  ]) {
    const session = createSession(() => {
      throw new Error('The session must not be called for an invalid id');
    });

    await assert.rejects(
      getAdminDepositSchedule(session, scheduleId),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'INVALID_ID');
        assert.equal(error.message, 'Invalid deposit schedule id');
        return true;
      }
    );
    assert.equal(session.calls.length, 0);
  }
});

test('getAdminDepositSchedule rejects a malformed schedule envelope with 502', async () => {
  for (const body of [
    {},
    { status: 'success' },
    { status: 'success', schedule: null },
    { status: 'success', schedule: [] },
    { status: 'success', schedule: 'not-an-object' },
  ]) {
    const session = createSession(() => json(body));

    await assert.rejects(getAdminDepositSchedule(session, SCHEDULE_ID), (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 502);
      assert.match(error.message, /unexpected deposit schedule response/i);
      return true;
    });
  }
});

test('createAdminDepositSchedule posts a validated body with an idempotency key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, '/v1/admin/deposit-schedules');
    assert.equal(options.method, 'POST');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return json({
      status: 'success',
      schedule: { ...SCHEDULE, depositPercentage: 25 },
    });
  });

  const schedule = await createAdminDepositSchedule(session, {
    booking: BOOKING_ID,
    depositPercentage: '25',
    balanceDueAt: '2027-01-20T09:15:00.000Z',
  });

  assert.equal(session.calls.length, 1);
  assert.deepEqual(session.calls[0].options.body, {
    booking: BOOKING_ID,
    depositPercentage: 25,
    balanceDueAt: '2027-01-20T09:15:00.000Z',
  });
  assert.equal(schedule.id, SCHEDULE_ID);
  assert.equal(schedule.booking.id, BOOKING_ID);
  assert.equal('_id' in schedule, false);
});

test('createAdminDepositSchedule omits an empty balanceDueAt and makes a new key per request', async () => {
  const session = createSession(() =>
    json({ status: 'success', schedule: SCHEDULE })
  );

  await createAdminDepositSchedule(session, {
    booking: BOOKING_ID,
    depositPercentage: 30,
    balanceDueAt: '',
  });
  await createAdminDepositSchedule(session, {
    booking: BOOKING_ID,
    depositPercentage: 30,
  });

  assert.equal(session.calls.length, 2);
  assert.deepEqual(session.calls[0].options.body, {
    booking: BOOKING_ID,
    depositPercentage: 30,
  });
  assert.equal('balanceDueAt' in session.calls[0].options.body, false);

  const firstKey = session.calls[0].options.headers['Idempotency-Key'];
  const secondKey = session.calls[1].options.headers['Idempotency-Key'];

  assert.match(firstKey, UUID_PATTERN);
  assert.match(secondKey, UUID_PATTERN);
  assert.notEqual(firstKey, secondKey);
});

test('createAdminDepositSchedule rejects invalid input before calling the API', async () => {
  const cases = [
    [{ booking: 'nope', depositPercentage: 30 }, 'booking'],
    [{ booking: BOOKING_ID, depositPercentage: 0 }, 'depositPercentage'],
    [{ booking: BOOKING_ID, depositPercentage: 100 }, 'depositPercentage'],
    [
      { booking: BOOKING_ID, depositPercentage: 30, balanceDueAt: 'not-a-date' },
      'balanceDueAt',
    ],
  ];

  for (const [input, field] of cases) {
    const session = createSession(() => {
      throw new Error('The session must not be called for invalid input');
    });

    await assert.rejects(createAdminDepositSchedule(session, input), (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors[field], `expected a ${field} error`);
      return true;
    });
    assert.equal(session.calls.length, 0);
  }
});

test('createAdminDepositSchedule rejects a malformed schedule envelope with 502', async () => {
  for (const body of [
    {},
    { status: 'success' },
    { status: 'success', schedule: null },
    { status: 'success', schedule: [] },
  ]) {
    const session = createSession(() => json(body));

    await assert.rejects(
      createAdminDepositSchedule(session, {
        booking: BOOKING_ID,
        depositPercentage: 30,
      }),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 502);
        assert.match(error.message, /unexpected deposit schedule response/i);
        return true;
      }
    );
  }
});

test('API errors keep their status, code and message for the BFF to map', async () => {
  for (const failure of [
    {
      status: 409,
      errorCode: 'DEPOSIT_SCHEDULE_EXISTS',
      message: 'This booking already has a deposit schedule',
    },
    {
      status: 409,
      errorCode: 'BOOKING_NOT_PAYABLE',
      message: 'A deposit schedule can only be created for a pending or confirmed booking',
    },
    {
      status: 400,
      errorCode: 'DEPOSIT_DUE_DATE_INVALID',
      message: 'balanceDueAt must be now or later and no later than the departure date',
    },
    {
      status: 404,
      errorCode: 'BOOKING_NOT_FOUND',
      message: 'Booking not found',
    },
  ]) {
    const session = createSession(() => {
      throw Object.assign(new Error(failure.message), failure);
    });

    await assert.rejects(
      createAdminDepositSchedule(session, {
        booking: BOOKING_ID,
        depositPercentage: 30,
      }),
      (error) => {
        assert.equal(error.status, failure.status);
        assert.equal(error.errorCode, failure.errorCode);
        assert.equal(error.message, failure.message);
        return true;
      }
    );
  }
});
