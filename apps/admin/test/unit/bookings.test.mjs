import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BOOKING_PAGE_SIZE,
  availableBookingActions,
  bookingActionSuccessMessage,
  bookingTravellerEmail,
  bookingTravellerName,
  canCancelBooking,
  canCompleteBooking,
  canConfirmBooking,
  canMarkNoShow,
  expandBookingDateFilter,
  formatBookingDate,
  formatBookingDateTime,
  formatHoldCountdown,
  getBookingReference,
  getBookingTour,
  getBookingUser,
  getHoldRemainingMs,
  isHoldExpired,
  paymentStatusLabel,
  validateBookingListQuery,
  validateCancellationReason,
} from '../../lib/bookings.js';

const USER_ID = 'a'.repeat(24);
const TOUR_ID = 'b'.repeat(24);

test('validateBookingListQuery applies defaults and accepts supported filters', () => {
  const defaults = validateBookingListQuery({});

  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    page: 1,
    limit: BOOKING_PAGE_SIZE,
  });

  const result = validateBookingListQuery({
    status: 'pending',
    paymentStatus: 'paid',
    tour: TOUR_ID,
    from: '2026-12-01',
    to: '2026-12-31',
    sortBy: 'departureDate:desc',
    page: '2',
    limit: '25',
  });

  assert.equal(result.valid, true);
  assert.equal(result.value.status, 'pending');
  assert.equal(result.value.paymentStatus, 'paid');
  assert.equal(result.value.tour, TOUR_ID);
  assert.equal(result.value.from, '2026-12-01');
  assert.equal(result.value.to, '2026-12-31');
  assert.equal(result.value.sortBy, 'departureDate:desc');
  assert.equal(result.value.page, 2);
  assert.equal(result.value.limit, 25);
});

test('validateBookingListQuery uses the first value of repeated query keys', () => {
  const result = validateBookingListQuery({
    status: ['confirmed', 'pending'],
    page: ['3', '9'],
  });

  assert.equal(result.valid, true);
  assert.equal(result.value.status, 'confirmed');
  assert.equal(result.value.page, 3);
});

test('validateBookingListQuery rejects invalid filters', () => {
  const invalidStatus = validateBookingListQuery({ status: 'mystery' });
  assert.equal(invalidStatus.valid, false);
  assert.ok(invalidStatus.errors.status);

  const invalidPayment = validateBookingListQuery({
    paymentStatus: 'processing',
  });
  assert.ok(invalidPayment.errors.paymentStatus);

  const invalidTour = validateBookingListQuery({ tour: 'not-an-id' });
  assert.ok(invalidTour.errors.tour);

  const invalidDate = validateBookingListQuery({ from: '2026-02-30' });
  assert.ok(invalidDate.errors.from);

  const invalidSort = validateBookingListQuery({ sortBy: 'createdAt:sideways' });
  assert.ok(invalidSort.errors.sortBy);

  const invalidPage = validateBookingListQuery({ page: '0' });
  assert.ok(invalidPage.errors.page);

  const invalidLimit = validateBookingListQuery({ limit: '51' });
  assert.ok(invalidLimit.errors.limit);
});

test('validateBookingListQuery rejects a reversed date range', () => {
  const result = validateBookingListQuery({
    from: '2026-12-31',
    to: '2026-12-01',
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.to);
  assert.equal(result.value.to, undefined);
});

test('expandBookingDateFilter covers whole calendar days', () => {
  assert.equal(
    expandBookingDateFilter('2026-12-01', 'start'),
    '2026-12-01T00:00:00.000Z'
  );
  assert.equal(
    expandBookingDateFilter('2026-12-01', 'end'),
    '2026-12-01T23:59:59.999Z'
  );
  assert.equal(
    expandBookingDateFilter('2026-12-01T12:30:00.000Z', 'end'),
    '2026-12-01T12:30:00.000Z'
  );
  assert.equal(expandBookingDateFilter(''), '');
});

test('validateCancellationReason trims and caps the reason', () => {
  assert.deepEqual(validateCancellationReason('  Duplicate request  '), {
    valid: true,
    message: '',
    value: 'Duplicate request',
  });

  const long = validateCancellationReason('x'.repeat(501));
  assert.equal(long.valid, false);
  assert.match(long.message, /500/);
});

test('booking action availability matches the API status machine', () => {
  const futureHold = new Date(Date.now() + 60_000).toISOString();
  const pastHold = new Date(Date.now() - 60_000).toISOString();

  const pending = { status: 'pending', holdExpiresAt: futureHold };
  assert.equal(canConfirmBooking(pending), true);
  assert.equal(canCancelBooking(pending.status), true);
  assert.deepEqual(availableBookingActions(pending), ['confirm', 'cancel']);

  const expiredUnpaid = {
    status: 'pending',
    holdExpiresAt: pastHold,
    paymentStatus: 'unpaid',
  };
  assert.equal(canConfirmBooking(expiredUnpaid), false);
  assert.deepEqual(availableBookingActions(expiredUnpaid), ['cancel']);

  const expiredPaid = {
    status: 'pending',
    holdExpiresAt: pastHold,
    paymentStatus: 'paid',
  };
  assert.equal(canConfirmBooking(expiredPaid), true);

  const depositPaid = {
    status: 'pending',
    holdExpiresAt: pastHold,
    paymentStatus: 'deposit_paid',
  };
  assert.equal(canConfirmBooking(depositPaid), true);
  assert.equal(paymentStatusLabel('deposit_paid'), 'Deposit paid');
  assert.equal(
    validateBookingListQuery({ paymentStatus: 'deposit_paid' }).valid,
    true
  );

  const confirmed = { status: 'confirmed' };
  assert.equal(canCompleteBooking(confirmed.status), true);
  assert.equal(canMarkNoShow(confirmed.status), true);
  assert.deepEqual(availableBookingActions(confirmed), [
    'complete',
    'no-show',
    'cancel',
  ]);

  assert.equal(canCompleteBooking('pending'), false);
  assert.equal(canMarkNoShow('pending'), false);
  assert.deepEqual(availableBookingActions({ status: 'completed' }), []);
  assert.equal(bookingActionSuccessMessage('confirm'), 'The booking has been confirmed.');
});

test('hold helpers report remaining time and expiry', () => {
  const now = Date.UTC(2026, 11, 17, 12, 0, 0);
  const booking = {
    status: 'pending',
    holdExpiresAt: new Date(now + 90_000).toISOString(),
  };

  assert.equal(getHoldRemainingMs(booking, now), 90_000);
  assert.equal(isHoldExpired(booking, now), false);
  assert.equal(formatHoldCountdown(90_000), '1:30');
  assert.equal(formatHoldCountdown(0), '0:00');

  assert.equal(isHoldExpired(booking, now + 90_000), true);
  assert.equal(getHoldRemainingMs(booking, now + 90_000), 0);
  assert.equal(isHoldExpired({ status: 'confirmed', holdExpiresAt: booking.holdExpiresAt }, now + 90_000), false);
});

test('booking presentation helpers handle populated and missing relations', () => {
  const booking = {
    id: '65f0aaaaaaaaaaaaaaaaaaaa',
    departureDate: '2026-12-20T00:00:00.000Z',
    user: { id: USER_ID, username: 'Tendai', email: 'tendai@example.com' },
    tour: { id: TOUR_ID, name: 'Victoria Falls', slug: 'victoria-falls' },
  };

  assert.equal(getBookingReference(booking), 'AAAAAAAA');
  assert.equal(formatBookingDate(booking.departureDate), 'December 20, 2026');
  assert.ok(formatBookingDateTime(booking.departureDate));
  assert.equal(bookingTravellerName(booking.user), 'Tendai');
  assert.equal(bookingTravellerEmail(booking.user), 'tendai@example.com');
  assert.equal(getBookingTour(booking)?.name, 'Victoria Falls');
  assert.equal(getBookingUser(booking)?.username, 'Tendai');

  assert.equal(bookingTravellerName(USER_ID), '');
  assert.equal(bookingTravellerEmail(null), '');
  assert.equal(getBookingTour({ tour: TOUR_ID }), null);
  assert.equal(getBookingUser({ user: USER_ID }), null);
});
