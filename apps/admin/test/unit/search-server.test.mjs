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
    if (path.startsWith('/v1/admin/support-tickets?')) {
      return json({ tickets: { results: overrides.supportTickets || [] } });
    }
    if (path.startsWith('/v1/admin/notification-outbox?')) {
      return json({ notifications: { results: overrides.notifications || [] } });
    }
    if (path.startsWith('/v1/admin/notification-templates?')) {
      return json({ templates: { results: overrides.notificationTemplates || [] } });
    }
    if (path.startsWith('/v1/admin/announcements?')) {
      return json({ announcements: { results: overrides.announcements || [] } });
    }
    if (path.startsWith('/v1/admin/promo-codes?')) {
      return json({ promoCodes: { results: overrides.promoCodes || [] } });
    }
    if (path.startsWith('/v1/admin/gift-cards?')) {
      return json({ giftCards: { results: overrides.giftCards || [] } });
    }
    if (path.startsWith('/v1/admin/reconciliation/runs?')) {
      return json({ runs: { results: overrides.reconciliationRuns || [] } });
    }
    if (path.startsWith('/v1/admin/reconciliation/exceptions?')) {
      return json({ exceptions: { results: overrides.reconciliationExceptions || [] } });
    }
    if (path.startsWith('/v1/admin/invoices?')) {
      return json({ invoices: { results: overrides.invoices || [] } });
    }
    if (path === '/v1/admin/roles') {
      return json({ roles: overrides.roles || [] });
    }
    if (path.startsWith('/v1/admin/exports?')) {
      return json({ exports: { results: overrides.exports || [] } });
    }
    if (path.startsWith('/v1/admin/webhooks?')) {
      return json({ webhookEvents: { results: overrides.webhooks || [] } });
    }
    if (path === '/v1/admin/reports') {
      return json({ reports: overrides.reports || [] });
    }
    if (path === '/v1/admin/report-views') {
      return json({ views: overrides.reportViews || [] });
    }
    if (path === '/v1/admin/jobs') {
      return json({ jobs: overrides.jobs || [] });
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

  assert.equal(session.calls.length, 23);
  const arrayPaths = new Set([
    '/v1/admin/roles',
    '/v1/admin/reports',
    '/v1/admin/report-views',
    '/v1/admin/jobs',
  ]);
  for (const call of session.calls) {
    if (arrayPaths.has(call.path)) continue;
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


test('searchAdmin includes the expanded administrative workspace entities', async () => {
  const records = {
    supportTickets: [
      {
        id: 'support-ticket-1',
        reference: 'TCK-1',
        subject: 'Needle support ticket',
        status: 'open',
        category: 'booking',
        priority: 'normal',
        requester: { name: 'Needle traveller' },
      },
    ],
    notifications: [
      {
        id: 'notification-1',
        type: 'booking.confirmed',
        channel: 'email',
        recipient: 'needle@example.com',
        template: 'booking-confirmed',
        status: 'failed',
        attempts: 2,
      },
    ],
    notificationTemplates: [
      {
        id: 'template-1',
        key: 'needle-template',
        subject: 'Needle template',
        channel: 'email',
        locale: 'en',
        version: 2,
        status: 'draft',
      },
    ],
    announcements: [
      { id: 'announcement-1', title: 'Needle announcement', body: 'Needle body', status: 'draft' },
    ],
    promoCodes: [
      {
        id: 'promo-1',
        code: 'NEEDLE10',
        description: 'Needle promotion',
        discountType: 'percentage',
        value: 10,
        currency: 'USD',
        active: true,
      },
    ],
    giftCards: [
      {
        id: 'gift-card-1',
        code: 'NEEDLE-GIFT',
        status: 'active',
        currency: 'USD',
        recipientName: 'Needle recipient',
      },
    ],
    reconciliationRuns: [
      {
        id: 'run-1',
        provider: 'paynow',
        status: 'completed',
        report: 'report-1',
        error: 'needle run',
      },
    ],
    reconciliationExceptions: [
      {
        id: 'exception-1',
        provider: 'paynow',
        status: 'open',
        code: 'amount_mismatch',
        description: 'Needle exception',
        run: 'run-1',
      },
    ],
    invoices: [
      {
        id: 'invoice-1',
        invoiceNumber: 'INV-NEEDLE',
        status: 'issued',
        currency: 'USD',
        totalMinor: 1000,
        balanceMinor: 1000,
        billingName: 'Needle billing',
        user: { id: USER_ID, username: 'needle' },
      },
    ],
    roles: [
      {
        key: 'needle_role',
        name: 'Needle role',
        description: 'Needle role description',
        permissions: ['needles'],
      },
    ],
    exports: [
      {
        id: 'export-1',
        kind: 'operations.bookings',
        format: 'csv',
        status: 'completed',
        fileName: 'needle-export.csv',
      },
    ],
    webhooks: [
      {
        id: 'webhook-1',
        provider: 'stripe',
        eventId: 'evt_needle',
        type: 'payment_intent.succeeded',
        status: 'processed',
        attempts: 1,
      },
    ],
    reports: [
      {
        key: 'analytics.needle',
        label: 'Needle report',
        description: 'Needle report description',
      },
    ],
    reportViews: [
      {
        id: 'view-1',
        name: 'Needle saved view',
        reportKey: 'analytics.revenue',
        parameters: {},
        isDefault: false,
        definitionVersion: 1,
      },
    ],
    jobs: [
      {
        name: 'needle:job',
        description: 'Needle scheduled job',
        status: 'healthy',
      },
    ],
  };

  const result = await searchAdmin(searchSession(records), { q: 'needle' });
  const groupTypes = result.groups.map((group) => group.type);

  for (const type of [
    'support_ticket',
    'notification',
    'notification_template',
    'announcement',
    'promo_code',
    'gift_card',
    'reconciliation_run',
    'reconciliation_exception',
    'invoice',
    'role',
    'export_job',
    'webhook_event',
    'report',
    'report_view',
    'job',
  ]) {
    assert.ok(groupTypes.includes(type), `missing search group: ${type}`);
  }

  const group = (type) => result.groups.find((entry) => entry.type === type);
  assert.equal(group('invoice').results[0].title, 'Invoice INV-NEEDLE');
  assert.equal(group('export_job').results[0].subtitle.includes('Completed'), true);
  assert.equal(group('webhook_event').results[0].title, 'Webhook payment_intent.succeeded');
  assert.equal(group('job').results[0].id, 'needle:job');

  assert.equal(group('promo_code').results[0].href, '/finance/promo-codes');
  assert.equal(
    group('reconciliation_run').results[0].href,
    '/finance/reconciliation?tab=runs&report=report-1'
  );
  assert.equal(
    group('report').results[0].href,
    '/reports?report=analytics.needle'
  );
  assert.equal(
    group('report_view').results[0].href,
    '/reports?report=analytics.revenue'
  );
});
