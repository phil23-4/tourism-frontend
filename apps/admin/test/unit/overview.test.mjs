import test from 'node:test';
import assert from 'node:assert/strict';

import {
  NOTIFICATIONS_PAGE_SIZE,
  bookingStatusRows,
  paymentStatusGroups,
  overviewStatusLabel,
  payoutStatusRows,
  roleBreakdownText,
  validateNotificationsListQuery,
} from '../../lib/overview.js';

test('notification list query validator applies defaults and bounds', () => {
  const defaults = validateNotificationsListQuery({});
  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    page: 1,
    limit: NOTIFICATIONS_PAGE_SIZE,
  });

  const query = validateNotificationsListQuery({ page: '2', limit: '50' });
  assert.equal(query.valid, true);
  assert.deepEqual(query.value, { page: 2, limit: 50 });
  assert.ok(validateNotificationsListQuery({ page: 0 }).errors.page);
  assert.ok(validateNotificationsListQuery({ limit: 101 }).errors.limit);
  assert.ok(validateNotificationsListQuery({ limit: 'nope' }).errors.limit);

  assert.equal(
    validateNotificationsListQuery({ page: ['3', '4'] }).value.page,
    3
  );
});

test('overview role text ignores zero counts and labels roles', () => {
  assert.equal(
    roleBreakdownText({
      byRole: { user: 9, guide: 2, leadGuide: 0, admin: 1 },
    }),
    '9 travellers · 2 guides · 1 administrator'
  );
  assert.equal(roleBreakdownText({}), '');
});

test('booking status rows include all states with percentages', () => {
  const rows = bookingStatusRows({
    total: 10,
    byStatus: { pending: 2, confirmed: 5, completed: 3 },
  });

  assert.deepEqual(
    rows.map((row) => [row.status, row.count, row.percent]),
    [
      ['pending', 2, 20],
      ['confirmed', 5, 50],
      ['completed', 3, 30],
      ['cancelled', 0, 0],
      ['no-show', 0, 0],
    ]
  );
});

test('payment groups and payout rows map API counters', () => {
  const groups = paymentStatusGroups({
    total: 9,
    byStatus: {
      succeeded: 3,
      partially_refunded: 1,
      refunded: 1,
      requires_payment: 1,
      requires_action: 1,
      processing: 1,
      failed: 1,
    },
  });

  assert.deepEqual(groups, {
    total: 9,
    settled: 5,
    inFlight: 3,
    failedOrCancelled: 1,
  });

  const rows = payoutStatusRows({
    total: 4,
    byStatus: { pending: 1, processing: 1, paid: 2 },
  });
  assert.deepEqual(
    rows.map((row) => [row.status, row.count, row.percent]),
    [
      ['pending', 1, 25],
      ['processing', 1, 25],
      ['paid', 2, 50],
      ['partially_reversed', 0, 0],
      ['failed', 0, 0],
    ]
  );
});

test('overview status labels turn API keys into readable text', () => {
  assert.equal(overviewStatusLabel('never_run'), 'Never run');
  assert.equal(overviewStatusLabel('healthy'), 'Healthy');
  assert.equal(overviewStatusLabel('booking_inquiry'), 'Booking inquiry');
  assert.equal(overviewStatusLabel(''), '');
  assert.equal(overviewStatusLabel(null), '');
});
