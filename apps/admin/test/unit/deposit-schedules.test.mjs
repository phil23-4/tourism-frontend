import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEPOSIT_SCHEDULE_ERROR_MESSAGES,
  DEPOSIT_SCHEDULE_MAX_PAGE_SIZE,
  DEPOSIT_SCHEDULE_PAGE_SIZE,
  DEPOSIT_SCHEDULE_STATUSES,
  DEPOSIT_SCHEDULE_STATUS_LABELS,
  depositScheduleAmounts,
  depositScheduleBooking,
  depositScheduleBookingId,
  depositScheduleErrorMessage,
  depositScheduleNextInstallment,
  depositSchedulePercentageLabel,
  depositScheduleProgressPercent,
  depositScheduleStatusLabel,
  depositScheduleStatusTone,
  formatDepositScheduleDateTime,
  normalizeDepositSchedule,
  toDepositScheduleIsoDate,
  validateDepositScheduleCreateInput,
  validateDepositScheduleListQuery,
} from '../../lib/deposit-schedules.js';

const BOOKING_ID = 'b'.repeat(24);
const SCHEDULE_ID = 'a'.repeat(24);

const SCHEDULE = {
  id: SCHEDULE_ID,
  booking: BOOKING_ID,
  currency: 'USD',
  totalMinor: 10000,
  depositPercentage: 30,
  depositAmountMinor: 3000,
  depositPaidMinor: 1000,
  balanceAmountMinor: 7000,
  balancePaidMinor: 500,
  status: 'pending_deposit',
};

test('deposit schedule statuses have labels and badge tones', () => {
  assert.deepEqual([...DEPOSIT_SCHEDULE_STATUSES], [
    'pending_deposit',
    'deposit_paid',
    'completed',
    'cancelled',
  ]);
  assert.equal(DEPOSIT_SCHEDULE_STATUS_LABELS.pending_deposit, 'Pending deposit');
  assert.equal(depositScheduleStatusLabel('deposit_paid'), 'Deposit paid');
  assert.equal(depositScheduleStatusLabel('unknown'), 'unknown');
  assert.equal(depositScheduleStatusLabel(''), 'Schedule');
  assert.equal(depositScheduleStatusTone('pending_deposit'), 'warning');
  assert.equal(depositScheduleStatusTone('deposit_paid'), 'positive');
  assert.equal(depositScheduleStatusTone('completed'), 'positive');
  assert.equal(depositScheduleStatusTone('cancelled'), 'neutral');
  assert.equal(depositScheduleStatusTone(undefined), 'neutral');
});

test('list query validator applies defaults and accepts supported filters', () => {
  const defaults = validateDepositScheduleListQuery({});

  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    page: 1,
    limit: DEPOSIT_SCHEDULE_PAGE_SIZE,
  });
  assert.equal(DEPOSIT_SCHEDULE_PAGE_SIZE, 10);
  assert.equal(DEPOSIT_SCHEDULE_MAX_PAGE_SIZE, 100);

  const filtered = validateDepositScheduleListQuery({
    status: 'deposit_paid',
    booking: BOOKING_ID,
    dueBefore: '2027-01-15',
    page: '2',
    limit: '25',
  });

  assert.equal(filtered.valid, true);
  assert.equal(filtered.value.status, 'deposit_paid');
  assert.equal(filtered.value.booking, BOOKING_ID);
  assert.equal(filtered.value.dueBefore, '2027-01-15T23:59:59.999Z');
  assert.equal(filtered.value.page, 2);
  assert.equal(filtered.value.limit, 25);

  for (const status of DEPOSIT_SCHEDULE_STATUSES) {
    assert.equal(
      validateDepositScheduleListQuery({ status }).value.status,
      status
    );
  }

  // Express may hand the BFF an array for a repeated query key.
  assert.equal(
    validateDepositScheduleListQuery({ status: ['completed', 'cancelled'] })
      .value.status,
    'completed'
  );
});

test('list query validator reports invalid filters', () => {
  assert.equal(
    validateDepositScheduleListQuery({ status: 'paid' }).errors.status,
    'Unknown deposit schedule status'
  );
  assert.ok(
    validateDepositScheduleListQuery({ booking: 'not-an-object-id' }).errors
      .booking
  );
  assert.ok(validateDepositScheduleListQuery({ dueBefore: 'nope' }).errors.dueBefore);
  assert.ok(
    validateDepositScheduleListQuery({ dueBefore: '2026-02-30' }).errors
      .dueBefore
  );
  assert.ok(validateDepositScheduleListQuery({ page: '0' }).errors.page);
  assert.ok(validateDepositScheduleListQuery({ page: '1.5' }).errors.page);
  assert.ok(validateDepositScheduleListQuery({ limit: '0' }).errors.limit);
  assert.ok(validateDepositScheduleListQuery({ limit: '101' }).errors.limit);
  assert.ok(validateDepositScheduleListQuery({ limit: 'abc' }).errors.limit);

  const invalid = validateDepositScheduleListQuery({
    status: 'paid',
    booking: 'nope',
    dueBefore: 'nope',
  });

  assert.equal(invalid.valid, false);
  assert.deepEqual(Object.keys(invalid.errors).sort(), [
    'booking',
    'dueBefore',
    'status',
  ]);
  assert.equal(validateDepositScheduleListQuery({ limit: '100' }).valid, true);
});

test('due date helper converts date-only and ISO values and rejects garbage', () => {
  assert.equal(
    toDepositScheduleIsoDate('2027-01-15'),
    '2027-01-15T23:59:59.999Z'
  );
  assert.equal(
    toDepositScheduleIsoDate('2027-01-15T10:30:00.000Z'),
    '2027-01-15T10:30:00.000Z'
  );
  assert.equal(
    toDepositScheduleIsoDate('2027-01-15T12:30:00+02:00'),
    '2027-01-15T10:30:00.000Z'
  );
  assert.equal(toDepositScheduleIsoDate(''), '');
  assert.equal(toDepositScheduleIsoDate('2026-02-30'), '');
  assert.equal(toDepositScheduleIsoDate('not-a-date'), '');
  assert.equal(toDepositScheduleIsoDate('2027-01-15T99:99:00Z'), '');
});

test('create validator accepts a valid payload and normalises the due date', () => {
  const minimal = validateDepositScheduleCreateInput({
    booking: ` ${BOOKING_ID} `,
    depositPercentage: '30',
  });

  assert.equal(minimal.valid, true);
  assert.deepEqual(minimal.value, {
    booking: BOOKING_ID,
    depositPercentage: 30,
  });
  assert.equal('balanceDueAt' in minimal.value, false);

  const dated = validateDepositScheduleCreateInput({
    booking: BOOKING_ID,
    depositPercentage: 25,
    balanceDueAt: '2027-01-15',
  });

  assert.equal(dated.valid, true);
  assert.equal(dated.value.balanceDueAt, '2027-01-15T23:59:59.999Z');

  const iso = validateDepositScheduleCreateInput({
    booking: BOOKING_ID,
    depositPercentage: 99,
    balanceDueAt: '2027-01-15T10:30:00.000Z',
  });

  assert.equal(iso.valid, true);
  assert.equal(iso.value.balanceDueAt, '2027-01-15T10:30:00.000Z');
});

test('create validator reports invalid booking, percentage and due date', () => {
  const missingBooking = validateDepositScheduleCreateInput({
    depositPercentage: 30,
  });
  assert.ok(missingBooking.errors.booking);

  const badBooking = validateDepositScheduleCreateInput({
    booking: 'b'.repeat(23),
    depositPercentage: 30,
  });
  assert.ok(badBooking.errors.booking);

  for (const depositPercentage of [
    undefined,
    '',
    null,
    0,
    100,
    12.5,
    '30.5',
    'abc',
    true,
  ]) {
    const invalid = validateDepositScheduleCreateInput({
      booking: BOOKING_ID,
      depositPercentage,
    });
    assert.equal(invalid.valid, false);
    assert.ok(
      invalid.errors.depositPercentage,
      `expected ${String(depositPercentage)} to be rejected`
    );
  }

  for (const depositPercentage of [1, 99, '1', '99']) {
    assert.equal(
      validateDepositScheduleCreateInput({
        booking: BOOKING_ID,
        depositPercentage,
      }).valid,
      true
    );
  }

  const badDue = validateDepositScheduleCreateInput({
    booking: BOOKING_ID,
    depositPercentage: 30,
    balanceDueAt: 'tomorrow-ish',
  });
  assert.ok(badDue.errors.balanceDueAt);
});

test('create validator can reject a balance due date in the past', () => {
  const now = new Date('2027-01-10T00:00:00.000Z');
  const past = validateDepositScheduleCreateInput(
    {
      booking: BOOKING_ID,
      depositPercentage: 30,
      balanceDueAt: '2027-01-09T23:59:59.000Z',
    },
    { now }
  );

  assert.equal(past.valid, false);
  assert.match(past.errors.balanceDueAt, /now or later/);

  const future = validateDepositScheduleCreateInput(
    {
      booking: BOOKING_ID,
      depositPercentage: 30,
      balanceDueAt: '2027-01-10T00:00:01.000Z',
    },
    { now }
  );

  assert.equal(future.valid, true);
  assert.equal(future.value.balanceDueAt, '2027-01-10T00:00:01.000Z');

  // Without a reference time, the API remains responsible for the window.
  assert.equal(
    validateDepositScheduleCreateInput({
      booking: BOOKING_ID,
      depositPercentage: 30,
      balanceDueAt: '2020-01-01T00:00:00.000Z',
    }).valid,
    true
  );
});

test('normalizeDepositSchedule rewrites ids recursively and tolerates missing dates', () => {
  const normalized = normalizeDepositSchedule({
    _id: SCHEDULE_ID,
    __v: 0,
    booking: {
      _id: BOOKING_ID,
      status: 'confirmed',
      paymentStatus: 'unpaid',
      departureDate: '2027-02-01T00:00:00.000Z',
    },
    depositAmountMinor: 3000,
    createdAt: undefined,
  });

  assert.equal(normalized.id, SCHEDULE_ID);
  assert.equal('_id' in normalized, false);
  assert.equal('__v' in normalized, false);
  assert.equal(normalized.booking.id, BOOKING_ID);
  assert.equal('_id' in normalized.booking, false);
  assert.equal(normalized.booking.status, 'confirmed');
  assert.equal('createdAt' in normalized, false);

  const fromPlainId = normalizeDepositSchedule({
    id: SCHEDULE_ID,
    _id: 'ignored',
    booking: [{ _id: BOOKING_ID }],
  });

  assert.equal(fromPlainId.id, SCHEDULE_ID);
  assert.equal(fromPlainId.booking[0].id, BOOKING_ID);

  assert.equal(normalizeDepositSchedule(null), null);
  assert.equal(normalizeDepositSchedule('text'), 'text');
});

test('depositScheduleAmounts derives remaining amounts and percentages', () => {
  const amounts = depositScheduleAmounts(SCHEDULE);

  assert.equal(amounts.totalMinor, 10000);
  assert.equal(amounts.depositAmountMinor, 3000);
  assert.equal(amounts.depositPaidMinor, 1000);
  assert.equal(amounts.depositRemainingMinor, 2000);
  assert.equal(amounts.balanceAmountMinor, 7000);
  assert.equal(amounts.balancePaidMinor, 500);
  assert.equal(amounts.balanceRemainingMinor, 6500);
  assert.equal(amounts.paidMinor, 1500);
  assert.equal(amounts.remainingMinor, 8500);
  assert.equal(amounts.depositProgress, 33);
  assert.equal(amounts.balanceProgress, 7);
  assert.equal(amounts.progress, 15);
});

test('depositScheduleAmounts clamps missing, zero and overpaid values', () => {
  const empty = depositScheduleAmounts({});
  assert.equal(empty.totalMinor, 0);
  assert.equal(empty.remainingMinor, 0);
  assert.equal(empty.progress, 0);

  const overpaid = depositScheduleAmounts({
    totalMinor: 5000,
    depositAmountMinor: 1000,
    depositPaidMinor: 1500,
    balanceAmountMinor: 4000,
    balancePaidMinor: 4000,
  });

  assert.equal(overpaid.depositRemainingMinor, 0);
  assert.equal(overpaid.balanceRemainingMinor, 0);
  assert.equal(overpaid.depositProgress, 100);
  assert.equal(overpaid.balanceProgress, 100);
  assert.equal(overpaid.remainingMinor, 0);

  // A missing total falls back to the two schedule amounts.
  assert.equal(
    depositScheduleAmounts({
      depositAmountMinor: 2500,
      balanceAmountMinor: 7500,
    }).totalMinor,
    10000
  );

  assert.equal(depositScheduleProgressPercent(50, 200), 25);
  assert.equal(depositScheduleProgressPercent(300, 200), 100);
  assert.equal(depositScheduleProgressPercent(0, 0), 0);
  assert.equal(depositScheduleProgressPercent(-5, 200), 0);
});

test('next installment mirrors the API display rule', () => {
  assert.deepEqual(depositScheduleNextInstallment(SCHEDULE), {
    purpose: 'deposit',
    label: 'Deposit',
    amountMinor: 2000,
  });

  const depositPaid = {
    ...SCHEDULE,
    status: 'deposit_paid',
    depositPaidMinor: 3000,
  };
  assert.deepEqual(depositScheduleNextInstallment(depositPaid), {
    purpose: 'balance',
    label: 'Balance',
    amountMinor: 6500,
  });

  assert.equal(
    depositScheduleNextInstallment({ ...SCHEDULE, status: 'completed' }),
    null
  );
  assert.equal(
    depositScheduleNextInstallment({ ...SCHEDULE, status: 'cancelled' }),
    null
  );
  assert.equal(
    depositScheduleNextInstallment({
      ...SCHEDULE,
      status: 'completed',
      depositPaidMinor: 3000,
      balancePaidMinor: 7000,
    }),
    null
  );
  assert.equal(depositScheduleNextInstallment(null), null);
});

test('booking ids, percentages and dates render safely', () => {
  assert.equal(depositScheduleBookingId(SCHEDULE), BOOKING_ID);
  assert.equal(
    depositScheduleBookingId({ booking: { _id: BOOKING_ID } }),
    BOOKING_ID
  );
  assert.equal(depositScheduleBooking(SCHEDULE), null);
  assert.deepEqual(depositScheduleBooking({ booking: { id: BOOKING_ID } }), {
    id: BOOKING_ID,
  });
  assert.equal(depositScheduleBookingId({}), '');

  assert.equal(depositSchedulePercentageLabel(30), '30%');
  assert.equal(depositSchedulePercentageLabel('25'), '25%');
  assert.equal(depositSchedulePercentageLabel(undefined), '—');

  assert.equal(formatDepositScheduleDateTime(null), '—');
  assert.equal(formatDepositScheduleDateTime('not-a-date'), '—');
  assert.equal(
    formatDepositScheduleDateTime('2027-01-15T10:30:00.000Z'),
    new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(new Date('2027-01-15T10:30:00.000Z'))
  );
});

test('API error codes map to operator-friendly copy', () => {
  for (const code of [
    'BOOKING_NOT_FOUND',
    'BOOKING_NOT_PAYABLE',
    'DEPOSIT_SCHEDULE_EXISTS',
    'DEPOSIT_SCHEDULE_NOT_ELIGIBLE',
    'DEPOSIT_SCHEDULE_ACTIVE_PAYMENT',
    'DEPOSIT_SCHEDULE_AMOUNT_INVALID',
    'DEPOSIT_PERCENTAGE_INVALID',
    'DEPOSIT_DUE_DATE_INVALID',
    'DEPOSIT_SCHEDULE_NOT_FOUND',
  ]) {
    assert.equal(
      depositScheduleErrorMessage({ errorCode: code, message: 'raw' }),
      DEPOSIT_SCHEDULE_ERROR_MESSAGES[code]
    );
    assert.equal(
      depositScheduleErrorMessage(code),
      DEPOSIT_SCHEDULE_ERROR_MESSAGES[code]
    );
  }

  assert.match(
    depositScheduleErrorMessage({ errorCode: 'DEPOSIT_SCHEDULE_EXISTS' }),
    /already has a deposit schedule/
  );
  assert.match(
    depositScheduleErrorMessage({ errorCode: 'DEPOSIT_DUE_DATE_INVALID' }),
    /departure date/
  );
  assert.equal(
    depositScheduleErrorMessage({ errorCode: 'UNKNOWN', message: 'Raw API message' }),
    'Raw API message'
  );
  assert.equal(
    depositScheduleErrorMessage({ message: '   ' }, 'Fallback copy'),
    'Fallback copy'
  );
  assert.equal(depositScheduleErrorMessage('Plain message'), 'Plain message');
  assert.equal(
    depositScheduleErrorMessage(null),
    'We could not complete that request. Please try again.'
  );
});
