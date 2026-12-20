import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  NOTIFICATION_OUTBOX_API,
  getAdminNotification,
  listAdminNotifications,
  retryAdminNotification,
} from '../../lib/notification-outbox-server.js';

const BOOKING_ID = 'a'.repeat(24);
const USER_ID = 'b'.repeat(24);
const NOTIFICATION_ID = 'c'.repeat(24);
const OTHER_NOTIFICATION_ID = 'd'.repeat(24);

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const RAW_NOTIFICATION = {
  _id: NOTIFICATION_ID,
  type: 'booking.confirmed',
  channel: 'email',
  recipient: 'jane@example.com',
  template: 'booking-confirmed',
  locale: 'en',
  respectPreferences: true,
  status: 'failed',
  attempts: 2,
  maxAttempts: 5,
  nextAttemptAt: '2026-12-01T10:00:00.000Z',
  lockedAt: null,
  lockId: null,
  sentAt: null,
  lastError: 'SMTP 550 mailbox unavailable',
  retryCount: 1,
  lastRetryAt: '2026-12-01T09:00:00.000Z',
  dedupeKey: 'booking-confirmed:booking:1',
  booking: {
    _id: BOOKING_ID,
    status: 'confirmed',
    paymentStatus: 'paid',
    totalPriceMinor: 125000,
    currency: 'USD',
    departureDate: '2026-12-20T00:00:00.000Z',
  },
  user: {
    _id: USER_ID,
    username: 'jane',
    email: 'jane@example.com',
    role: 'user',
  },
};

const RAW_DETAIL = {
  ...RAW_NOTIFICATION,
  payload: { bookingId: BOOKING_ID, name: 'Jane', total: 125000 },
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

function envelope(data) {
  return { ok: true, data: { status: 'success', ...data } };
}

test('listAdminNotifications validates filters before the API and maps the envelope', async () => {
  assert.equal(NOTIFICATION_OUTBOX_API, '/v1/admin/notification-outbox');

  const session = createSession((path) => {
    assert.ok(path.startsWith(`${NOTIFICATION_OUTBOX_API}?`));

    return envelope({
      notifications: {
        results: [
          RAW_NOTIFICATION,
          {
            id: OTHER_NOTIFICATION_ID,
            type: 'system.generic',
            channel: 'sms',
            recipient: '+263771000000',
            template: 'otp',
            status: 'sent',
            attempts: '1',
            maxAttempts: '3',
            retryCount: '0',
            sentAt: '2026-12-02T00:00:00.000Z',
            createdAt: '2026-12-01T00:00:00.000Z',
          },
        ],
        summary: { pending: 1, sent: '4', failed: 2 },
        page: '2',
        limit: '10',
        totalPages: '3',
        totalResults: '21',
      },
    });
  });

  const from = '2026-12-01T00:00:00.000Z';
  const to = '2026-12-15T00:00:00.000Z';
  const result = await listAdminNotifications(session, {
    status: 'failed',
    type: ' booking.confirmed ',
    channel: 'email',
    template: ' booking-confirmed ',
    recipient: ' jane@example.com ',
    booking: ` ${BOOKING_ID} `,
    user: ` ${USER_ID} `,
    from,
    to,
    page: '2',
    limit: '10',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, NOTIFICATION_OUTBOX_API);
  assert.equal(url.searchParams.get('status'), 'failed');
  assert.equal(url.searchParams.get('type'), 'booking.confirmed');
  assert.equal(url.searchParams.get('channel'), 'email');
  assert.equal(url.searchParams.get('template'), 'booking-confirmed');
  assert.equal(url.searchParams.get('recipient'), 'jane@example.com');
  assert.equal(url.searchParams.get('booking'), BOOKING_ID);
  assert.equal(url.searchParams.get('user'), USER_ID);
  assert.equal(url.searchParams.get('from'), from);
  assert.equal(url.searchParams.get('to'), to);
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');

  assert.deepEqual(result.summary, {
    pending: 1,
    processing: 0,
    sent: 4,
    failed: 2,
    skipped: 0,
  });
  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);
  assert.equal(result.notifications.length, 2);

  const first = result.notifications[0];

  assert.equal(first.id, NOTIFICATION_ID);
  assert.equal(first.type, 'booking.confirmed');
  assert.equal(first.channel, 'email');
  assert.equal(first.recipient, 'jane@example.com');
  assert.equal(first.template, 'booking-confirmed');
  assert.equal(first.payload, null);
  assert.equal(first.status, 'failed');
  assert.equal(first.attempts, 2);
  assert.equal(first.maxAttempts, 5);
  assert.equal(first.retryCount, 1);
  assert.equal(first.lastError, 'SMTP 550 mailbox unavailable');
  assert.equal(first.booking.id, BOOKING_ID);
  assert.equal(first.booking.status, 'confirmed');
  assert.equal(first.user.id, USER_ID);
  assert.equal(first.user.username, 'jane');
  assert.equal(first.user.role, 'user');
  assert.equal(first.createdAt, null);
  assert.equal(first.updatedAt, null);

  const second = result.notifications[1];

  assert.equal(second.id, OTHER_NOTIFICATION_ID);
  assert.equal(second.channel, 'sms');
  assert.equal(second.attempts, 1);
  assert.equal(second.maxAttempts, 3);
  assert.equal(second.retryCount, 0);
  assert.equal(second.sentAt, '2026-12-02T00:00:00.000Z');
  assert.equal(second.createdAt, '2026-12-01T00:00:00.000Z');
  assert.equal(second.payload, null);
  assert.equal(second.booking.id, null);
  assert.equal(second.booking.status, null);
  assert.equal(second.user.id, null);
  assert.equal(second.user.username, null);

  for (const [input, message] of [
    [{ status: 'archived' }, 'Choose a valid notification status'],
    [{ channel: 'push' }, 'Choose email, SMS or WhatsApp'],
  ]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => listAdminNotifications(unused, input),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'VALIDATION_ERROR');
        assert.equal(error.message, message);
        return true;
      }
    );
    assert.equal(unused.calls.length, 0);
  }

  for (const input of [
    { booking: 'nope' },
    { user: 'nope' },
    { from: 'not-a-date' },
    { to: '2026-02-30' },
    { page: '0' },
    { page: '1.5' },
    { limit: '101' },
    { type: 'x'.repeat(101) },
    { template: 'x'.repeat(121) },
    { recipient: 'x'.repeat(255) },
  ]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => listAdminNotifications(unused, input),
      (error) => error instanceof AdminBffError && error.status === 400
    );
    assert.equal(unused.calls.length, 0);
  }

  const defaults = createSession(() =>
    envelope({
      notifications: {
        results: [],
        summary: {},
        page: 1,
        limit: 25,
        totalPages: 0,
        totalResults: 0,
      },
    })
  );
  const empty = await listAdminNotifications(defaults, {});

  assert.equal(empty.notifications.length, 0);
  assert.deepEqual(empty.summary, {
    pending: 0,
    processing: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
  });
  assert.equal(empty.page, 1);
  assert.equal(empty.limit, 25);
  assert.equal(empty.totalPages, 0);
  assert.equal(empty.totalResults, 0);
  assert.equal(defaults.calls[0].path, `${NOTIFICATION_OUTBOX_API}?page=1&limit=25`);

  const dateLocal = createSession(() =>
    envelope({ notifications: { results: [], summary: {} } })
  );

  await listAdminNotifications(dateLocal, {
    from: '2026-12-01T10:30',
  });

  const dateUrl = new URL(dateLocal.calls[0].path, 'http://localhost');

  assert.equal(
    dateUrl.searchParams.get('from'),
    new Date('2026-12-01T10:30').toISOString()
  );
});

test('listAdminNotifications rejects malformed success envelopes with a 502', async () => {
  const badPayloads = [
    null,
    {},
    { notifications: { results: [], summary: {} } },
    { status: 'error', notifications: { results: [], summary: {} } },
    { status: 'success' },
    { status: 'success', notifications: [] },
    { status: 'success', notifications: {} },
    { status: 'success', notifications: { results: 'nope', summary: {} } },
    { status: 'success', notifications: { results: [null], summary: {} } },
    {
      status: 'success',
      notifications: { results: [{ type: 'system.generic' }], summary: {} },
    },
    { status: 'success', notifications: { results: [], summary: null } },
    { status: 'success', notifications: { results: [], summary: [] } },
    {
      status: 'success',
      notifications: { results: [], summary: { sent: 'many' } },
    },
    {
      status: 'success',
      notifications: { results: [], summary: { sent: -1 } },
    },
    {
      status: 'success',
      notifications: { results: [], summary: { sent: null } },
    },
  ];

  for (const data of badPayloads) {
    const session = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () => listAdminNotifications(session, {}),
      (error) => {
        assert.ok(error instanceof AdminBffError, JSON.stringify(data));
        assert.equal(error.status, 502);
        assert.match(error.message, /unexpected notification list response/);
        return true;
      }
    );
  }
});

test('getAdminNotification validates the id before upstream and normalises detail', async () => {
  const session = createSession((path) => {
    assert.equal(path, `${NOTIFICATION_OUTBOX_API}/${NOTIFICATION_ID}`);
    return envelope({ notification: RAW_DETAIL });
  });

  const notification = await getAdminNotification(session, NOTIFICATION_ID);

  assert.equal(notification.id, NOTIFICATION_ID);
  assert.equal(notification.type, 'booking.confirmed');
  assert.equal(notification.channel, 'email');
  assert.equal(notification.recipient, 'jane@example.com');
  assert.equal(notification.template, 'booking-confirmed');
  assert.deepEqual(notification.payload, {
    bookingId: BOOKING_ID,
    name: 'Jane',
    total: 125000,
  });
  assert.equal(notification.locale, 'en');
  assert.equal(notification.respectPreferences, true);
  assert.equal(notification.status, 'failed');
  assert.equal(notification.attempts, 2);
  assert.equal(notification.maxAttempts, 5);
  assert.equal(notification.nextAttemptAt, '2026-12-01T10:00:00.000Z');
  assert.equal(notification.lockedAt, null);
  assert.equal(notification.lockId, null);
  assert.equal(notification.sentAt, null);
  assert.equal(notification.lastError, 'SMTP 550 mailbox unavailable');
  assert.equal(notification.retryCount, 1);
  assert.equal(notification.lastRetryAt, '2026-12-01T09:00:00.000Z');
  assert.equal(notification.dedupeKey, 'booking-confirmed:booking:1');
  assert.equal(notification.booking.id, BOOKING_ID);
  assert.equal(notification.booking.status, 'confirmed');
  assert.equal(notification.booking.paymentStatus, 'paid');
  assert.equal(notification.booking.totalPriceMinor, 125000);
  assert.equal(notification.booking.currency, 'USD');
  assert.equal(notification.booking.departureDate, '2026-12-20T00:00:00.000Z');
  assert.equal(notification.user.id, USER_ID);
  assert.equal(notification.user.username, 'jane');
  assert.equal(notification.user.email, 'jane@example.com');
  assert.equal(notification.user.role, 'user');
  assert.equal(notification.createdAt, null);
  assert.equal(notification.updatedAt, null);

  for (const badId of ['nope', '', null, undefined, 'a'.repeat(23), 'a'.repeat(25), 42]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => getAdminNotification(unused, badId),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'VALIDATION_ERROR');
        assert.equal(error.message, 'Invalid notification id');
        assert.ok(error.errors.notificationId);
        return true;
      }
    );
    assert.equal(unused.calls.length, 0);
  }

  const badDetails = [
    {},
    { status: 'success' },
    { status: 'success', notification: null },
    { status: 'success', notification: [] },
    { status: 'success', notification: { type: 'system.generic' } },
    { notification: RAW_DETAIL },
  ];

  for (const data of badDetails) {
    const badSession = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () => getAdminNotification(badSession, NOTIFICATION_ID),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 502);
        assert.match(error.message, /unexpected notification detail response/);
        return true;
      }
    );
  }

  for (const apiError of [
    Object.assign(new Error('Notification not found'), {
      status: 404,
      errorCode: 'NOTIFICATION_NOT_FOUND',
    }),
    Object.assign(new Error('Forbidden'), {
      status: 403,
      errorCode: 'PERMISSION_DENIED',
    }),
  ]) {
    const failing = createSession(() => {
      throw apiError;
    });

    await assert.rejects(
      () => getAdminNotification(failing, NOTIFICATION_ID),
      (error) => error === apiError
    );
  }

  const unauthorized = createSession(() => ({ ok: false }));

  await assert.rejects(
    () => getAdminNotification(unauthorized, NOTIFICATION_ID),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 401);
      assert.equal(error.message, 'Please sign in again.');
      return true;
    }
  );
});

test('retryAdminNotification validates id and reason, posts with a fresh key and normalises the result', async () => {
  const pendingNotification = {
    _id: NOTIFICATION_ID,
    type: 'booking.confirmed',
    channel: 'email',
    recipient: 'jane@example.com',
    template: 'booking-confirmed',
    status: 'pending',
    attempts: 2,
    maxAttempts: 10,
    nextAttemptAt: '2026-12-01T12:00:00.000Z',
    lockedAt: null,
    lockId: null,
    sentAt: null,
    lastError: null,
    retryCount: 2,
    lastRetryAt: '2026-12-01T12:00:00.000Z',
    dedupeKey: 'booking-confirmed:booking:1',
    booking: BOOKING_ID,
    user: USER_ID,
    payload: { bookingId: BOOKING_ID },
  };
  const session = createSession((path, options) => {
    assert.equal(path, `${NOTIFICATION_OUTBOX_API}/${NOTIFICATION_ID}/retry`);
    assert.equal(options.method, 'POST');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({ notification: pendingNotification });
  });

  const notification = await retryAdminNotification(session, NOTIFICATION_ID, {
    reason: '  Provider outage  ',
    unexpected: 'ignored',
  });
  const call = session.calls[0];

  assert.deepEqual(call.options.body, { reason: 'Provider outage' });
  assert.deepEqual(Object.keys(call.options.body), ['reason']);
  assert.equal(notification.id, NOTIFICATION_ID);
  assert.equal(notification.status, 'pending');
  assert.equal(notification.attempts, 2);
  assert.equal(notification.maxAttempts, 10);
  assert.equal(notification.retryCount, 2);
  assert.equal(notification.lastError, null);
  assert.equal(notification.lastRetryAt, '2026-12-01T12:00:00.000Z');
  assert.equal(notification.nextAttemptAt, '2026-12-01T12:00:00.000Z');
  assert.deepEqual(notification.payload, { bookingId: BOOKING_ID });
  assert.equal(notification.booking.id, BOOKING_ID);
  assert.equal(notification.booking.status, null);
  assert.equal(notification.user.id, USER_ID);
  assert.equal(notification.user.role, null);

  const blank = createSession(() =>
    envelope({ notification: pendingNotification })
  );

  await retryAdminNotification(blank, NOTIFICATION_ID, {});
  assert.deepEqual(blank.calls[0].options.body, { reason: null });

  await retryAdminNotification(blank, NOTIFICATION_ID, { reason: '   ' });
  assert.deepEqual(blank.calls[1].options.body, { reason: null });

  await retryAdminNotification(blank, NOTIFICATION_ID);
  assert.deepEqual(blank.calls[2].options.body, { reason: null });

  const keys = blank.calls.map(
    (entry) => entry.options.headers['Idempotency-Key']
  );

  assert.equal(keys.length, 3);
  for (const key of keys) assert.match(key, UUID_PATTERN);
  assert.equal(new Set(keys).size, 3);

  for (const badId of ['nope', '', null, undefined, 'a'.repeat(25), 42]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => retryAdminNotification(unused, badId, {}),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'VALIDATION_ERROR');
        assert.ok(error.errors.notificationId);
        return true;
      }
    );
    assert.equal(unused.calls.length, 0);
  }

  for (const input of [
    { reason: 'r'.repeat(1001) },
    { reason: 42 },
    { reason: {} },
  ]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => retryAdminNotification(unused, NOTIFICATION_ID, input),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'VALIDATION_ERROR');
        assert.ok(error.errors.reason);
        return true;
      }
    );
    assert.equal(unused.calls.length, 0);
  }

  const tooLong = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => retryAdminNotification(tooLong, NOTIFICATION_ID, { reason: 'r'.repeat(1001) }),
    (error) => error.message === 'Keep the reason to 1000 characters or fewer'
  );

  const malformed = [
    { status: 'success' },
    { status: 'success', notification: null },
    { status: 'success', notification: [] },
    { status: 'success', notification: {} },
    { notification: pendingNotification },
  ];

  for (const data of malformed) {
    const badSession = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () => retryAdminNotification(badSession, NOTIFICATION_ID, {}),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 502);
        assert.match(error.message, /unexpected notification retry response/);
        return true;
      }
    );
  }

  const apiErrors = [
    Object.assign(new Error('Only failed notifications can be retried'), {
      status: 409,
      errorCode: 'NOTIFICATION_NOT_RETRYABLE',
    }),
    Object.assign(new Error('Notification not found'), {
      status: 404,
      errorCode: 'NOTIFICATION_NOT_FOUND',
    }),
    Object.assign(new Error('Idempotency-Key was already used'), {
      status: 409,
      errorCode: 'IDEMPOTENCY_KEY_REUSED',
    }),
    Object.assign(new Error('A request with this key is still in progress'), {
      status: 409,
      errorCode: 'IDEMPOTENCY_IN_PROGRESS',
    }),
    Object.assign(new Error('Idempotency-Key must be 8-128 characters'), {
      status: 400,
      errorCode: 'IDEMPOTENCY_KEY_INVALID',
    }),
    Object.assign(new Error('Forbidden'), {
      status: 403,
      errorCode: 'PERMISSION_DENIED',
    }),
  ];

  for (const apiError of apiErrors) {
    const failing = createSession(() => {
      throw apiError;
    });

    await assert.rejects(
      () => retryAdminNotification(failing, NOTIFICATION_ID, {}),
      (error) => error === apiError
    );
  }
});
