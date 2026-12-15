import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canCancelBooking,
  canCompleteBooking,
  canConfirmBooking,
  canMarkNoShow,
  findDeparture,
  formatBookingDate,
  formatBookingDateTime,
  formatHoldCountdown,
  getBookingReference,
  getHoldRemainingMs,
  getPartySizeLimit,
  isHoldExpired,
  paymentStatusLabel,
  upcomingAvailability,
  validateBookingListQuery,
  validateBookingRequest,
  validateCancellationReason,
  bookingStatusLabel,
  bookingDateKey,
} from '../../lib/bookings.js';
import { formatMajorAmount, formatMinorAmount } from '../../lib/money.js';

const TOUR_ID = '64b7a2f0f1a2b3c4d5e6f701';

const pendingBooking = {
  id: 'booking-12345678',
  status: 'pending',
  departureDate: '2027-02-01T00:00:00.000Z',
  holdExpiresAt: '2026-12-15T16:00:00.000Z',
  tour: { id: TOUR_ID, slug: 'a-test-tour', name: 'A test tour', duration: 3 },
};

test('money helpers format major and minor amounts with currency', () => {
  assert.equal(formatMajorAmount(25, 'USD'), '$25.00');
  assert.equal(formatMajorAmount(25, 'ZiG'), 'ZiG 25.00');
  assert.equal(formatMinorAmount(12345, 'USD'), '$123.45');
  assert.equal(formatMajorAmount(null, 'USD'), '');
});

test('booking date helpers stabilise API timestamps to calendar dates', () => {
  assert.equal(bookingDateKey('2027-04-27T09:00:00.000Z'), '2027-04-27');
  assert.equal(bookingDateKey('2027-04-27'), '2027-04-27');
  assert.equal(bookingDateKey('not-a-date'), '');
  assert.equal(formatBookingDate('2027-04-27T09:00:00.000Z'), 'April 27, 2027');
  assert.match(formatBookingDateTime('2027-04-27T09:00:00.000Z'), /2027/);
});

test('upcomingAvailability filters past dates, normalises date keys and sorts', () => {
  const now = new Date('2026-12-15T10:00:00.000Z');
  const dates = upcomingAvailability(
    [
      { departureDate: '2026-12-14T00:00:00.000Z', remaining: 4, capacity: 4 },
      { departureDate: '2027-01-05T00:00:00.000Z', remaining: 2, capacity: 4 },
      { departureDate: '2026-12-20T00:00:00.000Z', remaining: 4, capacity: 4 },
    ],
    now
  );

  assert.deepEqual(
    dates.map((date) => date.departureDate),
    ['2026-12-20', '2027-01-05']
  );
  assert.equal(findDeparture(dates, '2027-01-05').remaining, 2);
});

test('party size limits respect both remaining capacity and the tour maximum', () => {
  assert.equal(getPartySizeLimit({ remaining: 2 }, 10), 2);
  assert.equal(getPartySizeLimit({ remaining: 20 }, 10), 10);
  assert.equal(getPartySizeLimit({ remaining: 0 }, 10), 0);
  assert.equal(getPartySizeLimit(null, 10), 0);
});

test('validateBookingRequest mirrors the API booking shape', () => {
  const result = validateBookingRequest({
    tour: TOUR_ID,
    departureDate: '2027-02-01',
    partySize: '2',
    notes: '  Window seats please  ',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    tour: TOUR_ID,
    departureDate: '2027-02-01',
    partySize: 2,
    notes: 'Window seats please',
  });

  assert.equal(
    validateBookingRequest({
      tour: TOUR_ID,
      departureDate: '2027-02-30',
      partySize: 2,
    }).valid,
    false
  );
  assert.equal(
    validateBookingRequest({
      tour: TOUR_ID,
      departureDate: '2027-02-01',
      partySize: 0,
    }).valid,
    false
  );
  assert.equal(
    validateBookingRequest({
      tour: TOUR_ID,
      departureDate: '2027-02-01',
      partySize: 2,
      notes: 'x'.repeat(1001),
    }).valid,
    false
  );
});

test('booking list and cancellation validation reject invalid values', () => {
  assert.deepEqual(validateBookingListQuery({}).value, { page: 1, limit: 10 });
  assert.equal(validateBookingListQuery({ status: 'pending' }).valid, true);
  assert.equal(validateBookingListQuery({ status: 'unknown' }).valid, false);
  assert.equal(validateBookingListQuery({ page: '0' }).valid, false);
  assert.equal(validateBookingListQuery({ limit: '51' }).valid, false);
  assert.equal(validateCancellationReason('Plans changed').valid, true);
  assert.equal(validateCancellationReason('x'.repeat(501)).valid, false);
});

test('hold countdown helpers expose remaining time and expiry', () => {
  const now = Date.parse('2026-12-15T15:55:00.000Z');

  assert.equal(getHoldRemainingMs(pendingBooking, now), 300000);
  assert.equal(formatHoldCountdown(300000), '5:00');
  assert.equal(isHoldExpired(pendingBooking, now), false);
  assert.equal(
    isHoldExpired(pendingBooking, Date.parse('2026-12-15T16:00:01.000Z')),
    true
  );
  assert.equal(
    getHoldRemainingMs({ ...pendingBooking, status: 'confirmed' }, now),
    0
  );
});

test('booking state and display helpers follow the API status machine', () => {
  const now = Date.parse('2026-12-15T15:55:00.000Z');

  assert.equal(bookingStatusLabel('pending'), 'Pending');
  assert.equal(paymentStatusLabel('unpaid'), 'Not paid online');
  assert.equal(getBookingReference(pendingBooking), '12345678');
  assert.equal(canCancelBooking('pending'), true);
  assert.equal(canCancelBooking('completed'), false);
  assert.equal(canConfirmBooking(pendingBooking, now), true);
  assert.equal(
    canConfirmBooking(
      pendingBooking,
      Date.parse('2026-12-15T16:00:01.000Z')
    ),
    false
  );
  assert.equal(canCompleteBooking('confirmed'), true);
  assert.equal(canCompleteBooking('pending'), false);
  assert.equal(canMarkNoShow('confirmed'), true);
});
