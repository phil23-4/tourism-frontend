// Booking domain helpers shared by the admin BFF and browser UI.
//
// The API owns capacity, pricing snapshots and status transitions. These
// helpers mirror its query/action rules for validation and render booking
// state consistently across the queue and detail screens.

export const BOOKING_STATUSES = Object.freeze([
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'no-show',
]);

export const BOOKING_STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  'no-show': 'No-show',
});

export const BOOKING_PAYMENT_STATUSES = Object.freeze([
  'unpaid',
  'requires_payment',
  'deposit_paid',
  'paid',
  'failed',
  'refunded',
  'partially_refunded',
]);

export const BOOKING_PAYMENT_STATUS_LABELS = Object.freeze({
  unpaid: 'Not paid online',
  requires_payment: 'Awaiting payment',
  deposit_paid: 'Deposit paid',
  paid: 'Paid',
  failed: 'Payment failed',
  refunded: 'Refunded',
  partially_refunded: 'Partially refunded',
});

export const REFUND_STATUS_LABELS = Object.freeze({
  none: 'No refund',
  pending: 'Refund pending',
  refunded: 'Refunded',
  failed: 'Refund failed',
});

export const BOOKING_ACTIONS = Object.freeze([
  'confirm',
  'complete',
  'no-show',
  'cancel',
]);

export const BOOKING_ACTION_SUCCESS_MESSAGES = Object.freeze({
  confirm: 'The booking has been confirmed.',
  complete: 'The booking has been marked as completed.',
  'no-show': 'The booking has been marked as a no-show.',
  cancel: 'The booking has been cancelled.',
});

export const BOOKING_SORT_FIELDS = Object.freeze([
  'createdAt',
  'departureDate',
  'totalPriceMinor',
]);

export const BOOKING_PAGE_SIZE = 10;
export const BOOKING_MAX_PAGE_SIZE = 50;
export const CANCELLATION_REASON_MAX_LENGTH = 500;

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;
const SORT_BY_PATTERN =
  /^(createdAt|departureDate|totalPriceMinor)(:(asc|desc))?$/;

const PAID_PAYMENT_STATUSES = Object.freeze([
  'deposit_paid',
  'paid',
  'partially_refunded',
  'refunded',
]);

const QUERY_KEYS = [
  'status',
  'paymentStatus',
  'tour',
  'from',
  'to',
  'sortBy',
  'page',
  'limit',
];

const DEPARTURE_DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function isCalendarDate(value) {
  if (!DATE_ONLY_PATTERN.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function isValidDateFilter(value) {
  if (isCalendarDate(value)) return true;

  return (
    ISO_DATE_TIME_PATTERN.test(value) &&
    !Number.isNaN(new Date(value).getTime())
  );
}

export function isBookingId(value) {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

// The API compares from/to with `new Date(query.to)`, so a date-only `to`
// resolves to midnight. Expand date-only filters to cover the whole day.
export function expandBookingDateFilter(value, edge = 'start') {
  const raw = normalizeText(value);

  if (!raw) return '';

  if (isCalendarDate(raw)) {
    return `${raw}T${
      edge === 'end' ? '23:59:59.999' : '00:00:00.000'
    }Z`;
  }

  const date = new Date(raw);

  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString();
}

export function bookingStatusLabel(status) {
  return BOOKING_STATUS_LABELS[status] || status || 'Booking';
}

export function paymentStatusLabel(status) {
  return (
    BOOKING_PAYMENT_STATUS_LABELS[status] || status || 'Payment status unknown'
  );
}

export function refundStatusLabel(status) {
  return REFUND_STATUS_LABELS[status] || status || 'Refund status unknown';
}

export function bookingActionSuccessMessage(action) {
  return BOOKING_ACTION_SUCCESS_MESSAGES[action] || 'The booking has been updated.';
}

export function validateBookingListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = {};

  for (const key of QUERY_KEYS) {
    raw[key] = firstQueryValue(input?.[key]);
  }

  const status = normalizeText(raw.status);
  const paymentStatus = normalizeText(raw.paymentStatus);
  const tour = normalizeText(raw.tour);
  const from = normalizeText(raw.from);
  const to = normalizeText(raw.to);
  const sortBy = normalizeText(raw.sortBy);

  const page =
    raw.page === undefined || raw.page === null || raw.page === ''
      ? 1
      : Number(raw.page);
  const limit =
    raw.limit === undefined || raw.limit === null || raw.limit === ''
      ? BOOKING_PAGE_SIZE
      : Number(raw.limit);

  if (status) {
    if (BOOKING_STATUSES.includes(status)) {
      value.status = status;
    } else {
      errors.status = 'Unknown booking status';
    }
  }

  if (paymentStatus) {
    if (BOOKING_PAYMENT_STATUSES.includes(paymentStatus)) {
      value.paymentStatus = paymentStatus;
    } else {
      errors.paymentStatus = 'Unknown payment status';
    }
  }

  if (tour) {
    if (isBookingId(tour)) {
      value.tour = tour;
    } else {
      errors.tour = 'Choose a valid tour';
    }
  }

  if (from) {
    if (isValidDateFilter(from)) {
      value.from = from;
    } else {
      errors.from = 'Choose a valid start date';
    }
  }

  if (to) {
    if (isValidDateFilter(to)) {
      value.to = to;
    } else {
      errors.to = 'Choose a valid end date';
    }
  }

  if (
    !errors.from &&
    !errors.to &&
    value.from &&
    value.to &&
    Date.parse(expandBookingDateFilter(value.from, 'start')) >
      Date.parse(expandBookingDateFilter(value.to, 'end'))
  ) {
    errors.to = 'The end date must be on or after the start date';
  }

  if (sortBy) {
    if (SORT_BY_PATTERN.test(sortBy)) {
      value.sortBy = sortBy;
    } else {
      errors.sortBy = 'Choose a valid sort order';
    }
  }

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  } else {
    value.page = page;
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > BOOKING_MAX_PAGE_SIZE) {
    errors.limit = `Choose between 1 and ${BOOKING_MAX_PAGE_SIZE} bookings per page`;
  } else {
    value.limit = limit;
  }

  if (errors.to) delete value.to;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateCancellationReason(input) {
  const reason = typeof input === 'string' ? input.trim() : '';

  if (reason.length > CANCELLATION_REASON_MAX_LENGTH) {
    return {
      valid: false,
      message: `Cancellation reason must be ${CANCELLATION_REASON_MAX_LENGTH} characters or fewer`,
      value: '',
    };
  }

  return { valid: true, message: '', value: reason };
}

export function getBookingTour(booking) {
  if (booking?.tour && typeof booking.tour === 'object') return booking.tour;
  return null;
}

export function getBookingUser(booking) {
  if (booking?.user && typeof booking.user === 'object') return booking.user;
  return null;
}

export function bookingTravellerName(user) {
  if (!user || typeof user !== 'object') return '';
  return user.username || user.email || user.id || '';
}

export function bookingTravellerEmail(user) {
  if (!user || typeof user !== 'object') return '';
  return user.email || '';
}

export function getBookingReference(booking) {
  const id = typeof booking?.id === 'string' ? booking.id : '';
  return id ? id.slice(-8).toUpperCase() : '';
}

export function formatBookingDate(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';
  return DEPARTURE_DATE_FORMAT.format(date);
}

export function formatBookingDateTime(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';
  return DATE_TIME_FORMAT.format(date);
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

export function canConfirmBooking(booking, now = Date.now()) {
  if (booking?.status !== 'pending') return false;
  if (!isHoldExpired(booking, now)) return true;

  // The API still allows confirmation after expiry when a payment has already
  // succeeded, for consistency with the hold-expiry job.
  return PAID_PAYMENT_STATUSES.includes(booking?.paymentStatus);
}

export function canCompleteBooking(status) {
  return status === 'confirmed';
}

export function canMarkNoShow(status) {
  return status === 'confirmed';
}

export function canCancelBooking(status) {
  return ['pending', 'confirmed'].includes(status);
}

export function availableBookingActions(booking, now = Date.now()) {
  if (!booking) return [];

  const actions = [];

  if (canConfirmBooking(booking, now)) actions.push('confirm');
  if (canCompleteBooking(booking.status)) actions.push('complete');
  if (canMarkNoShow(booking.status)) actions.push('no-show');
  if (canCancelBooking(booking.status)) actions.push('cancel');

  return actions;
}
