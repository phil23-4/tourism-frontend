// Deposit schedule helpers shared by the admin BFF and browser UI.
//
// The API owns the schedule lifecycle: it calculates the deposit and balance
// amounts, enforces the due-date window and advances paid/status as payments
// settle. These helpers mirror its input rules, normalise ids for the admin UI
// and derive read-only progress/next-installment display values.

import { formatFinanceDateTime, isObjectId } from './finance.js';

export const DEPOSIT_SCHEDULE_STATUSES = Object.freeze([
  'pending_deposit',
  'deposit_paid',
  'completed',
  'cancelled',
]);

export const DEPOSIT_SCHEDULE_STATUS_LABELS = Object.freeze({
  pending_deposit: 'Pending deposit',
  deposit_paid: 'Deposit paid',
  completed: 'Completed',
  cancelled: 'Cancelled',
});

export const DEPOSIT_SCHEDULE_PAGE_SIZE = 10;
export const DEPOSIT_SCHEDULE_MAX_PAGE_SIZE = 100;
export const DEPOSIT_SCHEDULE_PERCENTAGE_MIN = 1;
export const DEPOSIT_SCHEDULE_PERCENTAGE_MAX = 99;

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?$/;

export const DEPOSIT_SCHEDULE_ERROR_MESSAGES = Object.freeze({
  BOOKING_NOT_FOUND:
    'That booking was not found. Check the booking ID and try again.',
  BOOKING_NOT_PAYABLE:
    'Deposit schedules can only be created for pending or confirmed bookings.',
  DEPOSIT_SCHEDULE_EXISTS:
    'This booking already has a deposit schedule. Open the existing schedule instead.',
  DEPOSIT_SCHEDULE_NOT_ELIGIBLE:
    'A deposit schedule cannot be created after a payment has succeeded.',
  DEPOSIT_SCHEDULE_ACTIVE_PAYMENT:
    'This booking has an in-progress payment. Cancel it before creating a deposit schedule.',
  DEPOSIT_SCHEDULE_AMOUNT_INVALID:
    'This booking does not have enough outstanding balance to split into a deposit and balance.',
  DEPOSIT_PERCENTAGE_INVALID:
    'Enter a whole-number deposit percentage between 1 and 99.',
  DEPOSIT_DUE_DATE_INVALID:
    'The balance due date must be now or later and no later than the departure date.',
  DEPOSIT_SCHEDULE_NOT_FOUND:
    'That deposit schedule was not found. It may have been removed.',
  VALIDATION_ERROR: 'Check the request and try again.',
  INVALID_ID: 'That record ID is not valid.',
});

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function pickQuery(input, keys) {
  const values = {};

  for (const key of keys) {
    values[key] = firstQueryValue(input?.[key]);
  }

  return values;
}

function isCalendarDate(value) {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

// Convert a `datetime-local` (browser local time), a date-only value or an ISO
// date-time into the ISO instant the API expects. Date-only values are treated
// as the end of that UTC day for balanceDueAt, so a due date selected in the
// UI still includes the whole day. Returns '' for anything unparseable.
export function toDepositScheduleIsoDate(value) {
  const raw = normalizeText(value);

  if (!raw) return '';

  if (DATE_ONLY_PATTERN.test(raw)) {
    if (!isCalendarDate(raw)) return '';
    return `${raw}T23:59:59.999Z`;
  }

  if (!ISO_DATE_TIME_PATTERN.test(raw)) return '';

  const date = new Date(raw);

  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString();
}

function normalizeDueBefore(value) {
  const raw = normalizeText(value);

  if (!raw) return '';

  if (DATE_ONLY_PATTERN.test(raw)) {
    if (!isCalendarDate(raw)) return '';
    return `${raw}T23:59:59.999Z`;
  }

  if (!ISO_DATE_TIME_PATTERN.test(raw)) return '';

  const date = new Date(raw);

  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString();
}

export function validateDepositScheduleListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = pickQuery(input, [
    'status',
    'booking',
    'dueBefore',
    'page',
    'limit',
  ]);
  const status = normalizeText(raw.status);
  const booking = normalizeText(raw.booking);
  const dueBefore = normalizeText(raw.dueBefore);

  if (status) {
    if (DEPOSIT_SCHEDULE_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Unknown deposit schedule status';
  }

  if (booking) {
    if (isObjectId(booking)) value.booking = booking;
    else errors.booking = 'Choose a valid booking';
  }

  if (dueBefore) {
    const normalized = normalizeDueBefore(dueBefore);

    if (normalized) value.dueBefore = normalized;
    else errors.dueBefore = 'Choose a valid due-before date';
  }

  const page =
    raw.page === undefined || raw.page === null || raw.page === ''
      ? 1
      : Number(raw.page);
  const limit =
    raw.limit === undefined || raw.limit === null || raw.limit === ''
      ? DEPOSIT_SCHEDULE_PAGE_SIZE
      : Number(raw.limit);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  } else {
    value.page = page;
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > DEPOSIT_SCHEDULE_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${DEPOSIT_SCHEDULE_MAX_PAGE_SIZE} items per page`;
  } else {
    value.limit = limit;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateDepositScheduleCreateInput(input = {}, options = {}) {
  const errors = {};
  const value = {};
  const booking = normalizeText(input?.booking);
  const rawPercentage = input?.depositPercentage;
  const depositPercentage =
    typeof rawPercentage === 'number' ||
    (typeof rawPercentage === 'string' && rawPercentage.trim() !== '')
      ? Number(rawPercentage)
      : NaN;
  const rawBalanceDueAt = normalizeText(input?.balanceDueAt);

  if (!booking) {
    errors.booking = 'Enter the booking ID';
  } else if (!isObjectId(booking)) {
    errors.booking = 'Enter a 24-character booking ID (hexadecimal)';
  } else {
    value.booking = booking;
  }

  if (
    !Number.isInteger(depositPercentage) ||
    depositPercentage < DEPOSIT_SCHEDULE_PERCENTAGE_MIN ||
    depositPercentage > DEPOSIT_SCHEDULE_PERCENTAGE_MAX
  ) {
    errors.depositPercentage = `Enter a whole number between ${DEPOSIT_SCHEDULE_PERCENTAGE_MIN} and ${DEPOSIT_SCHEDULE_PERCENTAGE_MAX}`;
  } else {
    value.depositPercentage = depositPercentage;
  }

  if (rawBalanceDueAt) {
    const iso = toDepositScheduleIsoDate(rawBalanceDueAt);

    if (!iso) {
      errors.balanceDueAt = 'Choose a valid balance due date and time';
    } else if (options?.now) {
      const now = new Date(options.now).getTime();

      if (!Number.isNaN(now) && Date.parse(iso) < now) {
        errors.balanceDueAt = 'The balance due date must be now or later';
      } else {
        value.balanceDueAt = iso;
      }
    } else {
      value.balanceDueAt = iso;
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

// Mongoose toJSON rewrites `_id` to `id` and strips timestamps on populated
// documents. Recursively normalise both shapes and tolerate missing dates.
export function normalizeDepositSchedule(raw) {
  if (Array.isArray(raw)) return raw.map(normalizeDepositSchedule);
  if (!raw || typeof raw !== 'object') return raw;
  if (raw instanceof Date) return raw;

  const normalized = {};

  for (const [key, value] of Object.entries(raw)) {
    if (key === '__v' || value === undefined) continue;

    if (key === '_id') {
      if (normalized.id === undefined) normalized.id = value;
      continue;
    }

    normalized[key] =
      value && typeof value === 'object' && !(value instanceof Date)
        ? normalizeDepositSchedule(value)
        : value;
  }

  if (normalized.id === undefined && raw._id !== undefined) {
    normalized.id = raw._id;
  }

  return normalized;
}

function toMinor(value) {
  const number = Number(value);

  if (!Number.isFinite(number) || number <= 0) return 0;
  return Math.round(number);
}

export function depositScheduleProgressPercent(paidMinor, amountMinor) {
  const amount = toMinor(amountMinor);

  if (amount <= 0) return 0;

  const paid = toMinor(paidMinor);
  return Math.min(100, Math.max(0, Math.round((paid / amount) * 100)));
}

export function depositScheduleAmounts(schedule) {
  const depositAmountMinor = toMinor(schedule?.depositAmountMinor);
  const depositPaidMinor = toMinor(schedule?.depositPaidMinor);
  const balanceAmountMinor = toMinor(schedule?.balanceAmountMinor);
  const balancePaidMinor = toMinor(schedule?.balancePaidMinor);
  const depositRemainingMinor = Math.max(
    0,
    depositAmountMinor - depositPaidMinor
  );
  const balanceRemainingMinor = Math.max(
    0,
    balanceAmountMinor - balancePaidMinor
  );
  const declaredTotal = Number(schedule?.totalMinor);
  const totalMinor =
    Number.isFinite(declaredTotal) && declaredTotal > 0
      ? Math.round(declaredTotal)
      : depositAmountMinor + balanceAmountMinor;
  const paidMinor = depositPaidMinor + balancePaidMinor;

  return {
    totalMinor,
    depositAmountMinor,
    depositPaidMinor,
    depositRemainingMinor,
    balanceAmountMinor,
    balancePaidMinor,
    balanceRemainingMinor,
    paidMinor,
    remainingMinor: depositRemainingMinor + balanceRemainingMinor,
    depositProgress: depositScheduleProgressPercent(
      depositPaidMinor,
      depositAmountMinor
    ),
    balanceProgress: depositScheduleProgressPercent(
      balancePaidMinor,
      balanceAmountMinor
    ),
    progress: depositScheduleProgressPercent(
      paidMinor,
      depositAmountMinor + balanceAmountMinor
    ),
  };
}

// Read-only mirror of the API's nextInstallment helper. The API does not expose
// the next installment, so this is display-only and is never sent back.
export function depositScheduleNextInstallment(schedule) {
  if (!schedule || ['completed', 'cancelled'].includes(schedule.status)) {
    return null;
  }

  const amounts = depositScheduleAmounts(schedule);

  if (amounts.depositRemainingMinor > 0) {
    return {
      purpose: 'deposit',
      label: 'Deposit',
      amountMinor: amounts.depositRemainingMinor,
    };
  }

  if (amounts.balanceRemainingMinor > 0) {
    return {
      purpose: 'balance',
      label: 'Balance',
      amountMinor: amounts.balanceRemainingMinor,
    };
  }

  return null;
}

export function depositScheduleStatusLabel(status) {
  return DEPOSIT_SCHEDULE_STATUS_LABELS[status] || status || 'Schedule';
}

export function depositScheduleStatusTone(status) {
  if (status === 'pending_deposit') return 'warning';
  if (status === 'deposit_paid' || status === 'completed') return 'positive';
  return 'neutral';
}

export function depositScheduleBooking(schedule) {
  const booking = schedule?.booking;

  if (booking && typeof booking === 'object') return booking;
  return null;
}

export function depositScheduleBookingId(schedule) {
  const booking = schedule?.booking;

  if (typeof booking === 'string') return booking;
  if (booking && typeof booking === 'object') {
    return booking.id || booking._id || '';
  }

  return '';
}

export function formatDepositScheduleDateTime(value) {
  return formatFinanceDateTime(value) || '—';
}

export function depositSchedulePercentageLabel(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return '—';
  return `${number}%`;
}

export function depositScheduleErrorMessage(error, fallback) {
  if (typeof error === 'string') {
    if (DEPOSIT_SCHEDULE_ERROR_MESSAGES[error]) {
      return DEPOSIT_SCHEDULE_ERROR_MESSAGES[error];
    }
    return error.trim() || fallback || '';
  }

  const code = typeof error?.errorCode === 'string' ? error.errorCode : '';

  if (code && DEPOSIT_SCHEDULE_ERROR_MESSAGES[code]) {
    return DEPOSIT_SCHEDULE_ERROR_MESSAGES[code];
  }

  const message = typeof error?.message === 'string' ? error.message.trim() : '';

  if (message) return message;
  return (
    fallback || 'We could not complete that request. Please try again.'
  );
}
