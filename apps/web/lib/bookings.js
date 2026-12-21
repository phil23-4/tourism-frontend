// Booking domain helpers shared by the BFF and the browser UI.
//
// The API owns capacity, pricing snapshots and status transitions. These
// helpers validate request shapes, filter past departures and present booking
// state consistently.

import { formatDisplayDate, parseIsoDate } from './calendar.js';
import { isObjectId } from './ids.js';
import { normalizeText } from './validation.js';

export const BOOKING_STATUSES = Object.freeze([
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'no-show',
]);

export const PAYMENT_STATUSES = Object.freeze([
  'unpaid',
  'requires_payment',
  'requires_action',
  'processing',
  'deposit_paid',
  'paid',
  'failed',
  'refunded',
  'partially_refunded',
]);

export const BOOKING_STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  'no-show': 'No-show',
});

export const PAYMENT_STATUS_LABELS = Object.freeze({
  unpaid: 'Not paid online',
  requires_payment: 'Awaiting payment',
  requires_action: 'Payment action needed',
  processing: 'Payment processing',
  deposit_paid: 'Deposit paid',
  paid: 'Paid',
  failed: 'Payment failed',
  refunded: 'Refunded',
  partially_refunded: 'Partially refunded',
});

export const BOOKING_NOTES_LIMIT = 1000;
export const MAX_PARTY_SIZE = 100;

export function bookingStatusLabel(status) {
  return BOOKING_STATUS_LABELS[status] || status || 'Booking';
}

export function paymentStatusLabel(status) {
  return PAYMENT_STATUS_LABELS[status] || status || 'Payment status unknown';
}

export function bookingDateKey(value) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return parseIsoDate(value) ? value : '';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function todayDateKey(now = new Date()) {
  return new Date(now).toISOString().slice(0, 10);
}

export function formatBookingDate(value) {
  const key = bookingDateKey(value);
  return key ? formatDisplayDate(key) : '';
}

export function upcomingAvailability(availability = [], now = new Date()) {
  const today = todayDateKey(now);

  return availability
    .map((item) => ({
      ...item,
      departureDate: bookingDateKey(item.departureDate),
    }))
    .filter((item) => item.departureDate && item.departureDate >= today)
    .sort((a, b) => a.departureDate.localeCompare(b.departureDate));
}

export function findDeparture(availability = [], departureDate) {
  return (
    availability.find(
      (item) => bookingDateKey(item.departureDate) === departureDate
    ) || null
  );
}

export function getPartySizeLimit(departure, maxGroupSize) {
  if (!departure) return 0;

  const groupLimit = Number(maxGroupSize);
  const remaining = Number(departure?.remaining);

  if (!Number.isFinite(groupLimit) || groupLimit < 1) return 0;

  const limit = Number.isFinite(remaining)
    ? Math.min(groupLimit, remaining)
    : groupLimit;

  return Math.max(0, Math.floor(limit));
}

export function validateBookingRequest(input = {}) {
  const errors = {};
  const value = {};
  const tour = typeof input.tour === 'string' ? input.tour : '';
  const departureDate = normalizeText(input.departureDate);
  const partySize = Number(input.partySize);
  const notes = normalizeText(input.notes);
  const hasNotes = Object.prototype.hasOwnProperty.call(input, 'notes');

  if (!isObjectId(tour)) {
    errors.tour = 'Choose a tour to book';
  } else {
    value.tour = tour;
  }

  if (!parseIsoDate(departureDate)) {
    errors.departureDate = 'Choose a valid departure date';
  } else {
    value.departureDate = departureDate;
  }

  if (!Number.isInteger(partySize) || partySize < 1) {
    errors.partySize = 'Choose at least one traveller';
  } else if (partySize > MAX_PARTY_SIZE) {
    errors.partySize = `Book at most ${MAX_PARTY_SIZE} travellers at a time`;
  } else {
    value.partySize = partySize;
  }

  if (notes.length > BOOKING_NOTES_LIMIT) {
    errors.notes = `Notes must be ${BOOKING_NOTES_LIMIT} characters or fewer`;
  } else if (hasNotes && notes) {
    value.notes = notes;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

export function validateCancellationReason(input) {
  const reason = normalizeText(input);

  if (reason.length > 500) {
    return {
      valid: false,
      message: 'Cancellation reason must be 500 characters or fewer',
      value: '',
    };
  }

  return { valid: true, message: '', value: reason };
}

export function getBookingTour(booking) {
  if (booking?.tour && typeof booking.tour === 'object') return booking.tour;
  return null;
}

export function getBookingReference(booking) {
  const id = typeof booking?.id === 'string' ? booking.id : '';
  return id ? id.slice(-8).toUpperCase() : '';
}

export function getHoldRemainingMs(booking, now = Date.now()) {
  if (!booking || booking.status !== 'pending' || !booking.holdExpiresAt) {
    return 0;
  }

  const expiresAt = new Date(booking.holdExpiresAt).getTime();

  if (Number.isNaN(expiresAt)) return 0;
  return Math.max(0, expiresAt - Number(now));
}

export function isHoldExpired(booking, now = Date.now()) {
  if (!booking || booking.status !== 'pending' || !booking.holdExpiresAt) {
    return false;
  }

  const expiresAt = new Date(booking.holdExpiresAt).getTime();
  return Number.isFinite(expiresAt) && expiresAt <= Number(now);
}

export function formatHoldCountdown(ms) {
  const totalSeconds = Math.max(0, Math.ceil(Number(ms) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function canCancelBooking(status) {
  return ['pending', 'confirmed'].includes(status);
}


export const BOOKING_PAGE_SIZE = 10;
export const BOOKING_MAX_PAGE_SIZE = 50;

export function validateBookingListQuery(input = {}) {
  const errors = {};
  const value = {};
  const statusRaw = normalizeText(input.status);
  const pageRaw = input.page;
  const limitRaw = input.limit;
  const page = pageRaw === undefined || pageRaw === '' ? 1 : Number(pageRaw);
  const limit =
    limitRaw === undefined || limitRaw === ''
      ? BOOKING_PAGE_SIZE
      : Number(limitRaw);

  if (statusRaw) {
    if (!BOOKING_STATUSES.includes(statusRaw)) {
      errors.status = 'Unknown booking status';
    } else {
      value.status = statusRaw;
    }
  }

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  } else {
    value.page = page;
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > BOOKING_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${BOOKING_MAX_PAGE_SIZE} bookings per page`;
  } else {
    value.limit = limit;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

export function formatBookingDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const DEPOSIT_SCHEDULE_STATUS_LABELS = Object.freeze({
  pending_deposit: 'Deposit pending',
  deposit_paid: 'Deposit paid',
  completed: 'Completed',
  cancelled: 'Cancelled',
});

export function depositScheduleStatusLabel(status) {
  return (
    DEPOSIT_SCHEDULE_STATUS_LABELS[status] ||
    (status ? String(status) : 'Payment schedule')
  );
}

function asMinor(value) {
  if (value === null || value === undefined || value === '') return null;

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount);
}

// Read-only view of the stored booking pricing snapshot. New bookings always
// carry subtotal/amountDue/paidAmount. Older bookings may only have
// totalPriceMinor + paymentStatus, so derive conservative fallbacks there
// instead of inventing paid amounts.
export function bookingPriceBreakdown(booking = {}) {
  const totalMinor = asMinor(booking.totalPriceMinor);
  const promoDiscountMinor = asMinor(booking.promoDiscountMinor) || 0;
  const giftCardCreditMinor = asMinor(booking.giftCardCreditMinor) || 0;

  let subtotalMinor = asMinor(booking.subtotalMinor);
  if (subtotalMinor === null && totalMinor !== null) {
    subtotalMinor = totalMinor + promoDiscountMinor;
  }

  const amountDueMinor =
    asMinor(booking.amountDueMinor) ??
    (totalMinor !== null
      ? Math.max(0, totalMinor - giftCardCreditMinor)
      : null);

  let paidAmountMinor = asMinor(booking.paidAmountMinor);

  if (paidAmountMinor === null && amountDueMinor !== null) {
    if (booking.paymentStatus === 'paid') {
      paidAmountMinor = amountDueMinor;
    } else if (
      booking.paymentStatus === 'unpaid' ||
      booking.paymentStatus === 'failed'
    ) {
      paidAmountMinor = 0;
    }
  }

  const pendingBalanceMinor =
    amountDueMinor !== null && paidAmountMinor !== null
      ? Math.max(0, amountDueMinor - paidAmountMinor)
      : null;

  return {
    subtotalMinor,
    promoDiscountMinor,
    totalMinor,
    giftCardCreditMinor,
    amountDueMinor,
    paidAmountMinor,
    pendingBalanceMinor,
    hasPromoDiscount: promoDiscountMinor > 0,
    hasGiftCardCredit: giftCardCreditMinor > 0,
    fullyPaidAt: booking.fullyPaidAt || null,
    paidAt: booking.paidAt || null,
  };
}

// Derived display data for GET /bookings/:bookingId/payment-schedule. All
// arithmetic is clamped to non-negative values; the API remains the authority
// for the persisted schedule.
export function depositScheduleSummary(schedule = {}) {
  const totalMinor = asMinor(schedule.totalMinor);
  const depositPercentage = Number(schedule.depositPercentage);
  const depositAmountMinor = asMinor(schedule.depositAmountMinor);
  const depositPaidMinor = asMinor(schedule.depositPaidMinor) || 0;
  const balanceAmountMinor = asMinor(schedule.balanceAmountMinor);
  const balancePaidMinor = asMinor(schedule.balancePaidMinor) || 0;

  const depositRemainingMinor =
    depositAmountMinor !== null
      ? Math.max(0, depositAmountMinor - depositPaidMinor)
      : null;
  const balanceRemainingMinor =
    balanceAmountMinor !== null
      ? Math.max(0, balanceAmountMinor - balancePaidMinor)
      : null;

  const totalPaidMinor = depositPaidMinor + balancePaidMinor;
  const totalRemainingMinor =
    depositRemainingMinor !== null || balanceRemainingMinor !== null
      ? (depositRemainingMinor || 0) + (balanceRemainingMinor || 0)
      : null;
  const paidPercent =
    totalMinor !== null && totalMinor > 0
      ? Math.min(100, Math.round((totalPaidMinor / totalMinor) * 100))
      : 0;

  const terminal = ['completed', 'cancelled'].includes(schedule.status);
  let nextInstallment = null;

  if (!terminal) {
    if (depositRemainingMinor !== null && depositRemainingMinor > 0) {
      nextInstallment = {
        kind: 'deposit',
        label: 'Deposit',
        amountMinor: depositRemainingMinor,
        dueAt: schedule.depositDueAt || null,
      };
    } else if (
      balanceRemainingMinor !== null &&
      balanceRemainingMinor > 0
    ) {
      nextInstallment = {
        kind: 'balance',
        label: 'Balance',
        amountMinor: balanceRemainingMinor,
        dueAt: schedule.balanceDueAt || null,
      };
    }
  }

  return {
    totalMinor,
    depositPercentage: Number.isFinite(depositPercentage)
      ? depositPercentage
      : null,
    depositAmountMinor,
    depositPaidMinor,
    depositRemainingMinor,
    balanceAmountMinor,
    balancePaidMinor,
    balanceRemainingMinor,
    totalPaidMinor,
    totalRemainingMinor,
    paidPercent,
    nextInstallment,
    status: schedule.status || '',
    statusLabel: depositScheduleStatusLabel(schedule.status),
  };
}
