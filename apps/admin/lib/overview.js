// Overview dashboard helpers shared by the admin BFF and browser UI.

import { BOOKING_STATUSES, bookingStatusLabel } from './bookings.js';
import {
  PAYOUT_STATUSES,
  payoutStatusLabel,
} from './finance.js';
import { roleLabel } from './users.js';

export const NOTIFICATIONS_PAGE_SIZE = 20;
export const NOTIFICATIONS_MAX_PAGE_SIZE = 100;
export const OVERVIEW_ACTIVITY_LIMIT = 8;

const SETTLED_PAYMENT_STATUSES = ['succeeded', 'partially_refunded', 'refunded'];
const IN_FLIGHT_PAYMENT_STATUSES = [
  'requires_payment',
  'requires_action',
  'processing',
  'requires_capture',
  'requires_reconciliation',
];
const FAILED_PAYMENT_STATUSES = ['failed', 'cancelled'];
const ROLE_PLURALS = Object.freeze({
  user: 'travellers',
  guide: 'guides',
  leadGuide: 'lead guides',
  admin: 'administrators',
});

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function count(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

export function validateNotificationsListQuery(input = {}) {
  const errors = {};
  const value = {};
  const rawPage = firstQueryValue(input?.page);
  const rawLimit = firstQueryValue(input?.limit);
  const page =
    rawPage === undefined || rawPage === null || rawPage === ''
      ? 1
      : Number(rawPage);
  const limit =
    rawLimit === undefined || rawLimit === null || rawLimit === ''
      ? NOTIFICATIONS_PAGE_SIZE
      : Number(rawLimit);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  } else {
    value.page = page;
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > NOTIFICATIONS_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${NOTIFICATIONS_MAX_PAGE_SIZE} items per page`;
  } else {
    value.limit = limit;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function roleBreakdownText(users, roles) {
  const byRole = users?.byRole || {};

  return Object.entries(byRole)
    .map(([role, total]) => ({
      role,
      total: count(total),
    }))
    .filter((entry) => entry.total > 0)
    .map(
      (entry) =>
        `${entry.total} ${
          entry.total === 1
            ? roleLabel(entry.role, roles).toLowerCase()
            : ROLE_PLURALS[entry.role] ||
              roleLabel(entry.role, roles).toLowerCase()
        }`
    )
    .join(' · ');
}

export function bookingStatusRows(bookings) {
  const total = count(bookings?.total);
  const byStatus = bookings?.byStatus || {};

  return BOOKING_STATUSES.map((status) => {
    const statusCount = count(byStatus[status]);
    return {
      status,
      label: bookingStatusLabel(status),
      count: statusCount,
      percent: total > 0 ? Math.round((statusCount / total) * 100) : 0,
    };
  });
}

export function paymentStatusGroups(payments) {
  const byStatus = payments?.byStatus || {};
  const sum = (statuses) =>
    statuses.reduce((total, status) => total + count(byStatus[status]), 0);

  return {
    total: count(payments?.total),
    settled: sum(SETTLED_PAYMENT_STATUSES),
    inFlight: sum(IN_FLIGHT_PAYMENT_STATUSES),
    failedOrCancelled: sum(FAILED_PAYMENT_STATUSES),
  };
}

export function payoutStatusRows(payouts) {
  const total = count(payouts?.total);
  const byStatus = payouts?.byStatus || {};

  return PAYOUT_STATUSES.map((status) => {
    const statusCount = count(byStatus[status]);
    return {
      status,
      label: payoutStatusLabel(status),
      count: statusCount,
      percent: total > 0 ? Math.round((statusCount / total) * 100) : 0,
    };
  });
}

// Human-readable form of a status key used by the permission-filtered
// operational overview facets (jobs, webhooks, exports, support).
export function overviewStatusLabel(status) {
  const text = String(status || '').replace(/_/g, ' ').trim();
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}
