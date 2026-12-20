import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EMPTY_NOTIFICATION_FILTERS,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_CHANNEL_LABELS,
  NOTIFICATION_FILTER_KEYS,
  NOTIFICATION_OUTBOX_MAX_PAGE_SIZE,
  NOTIFICATION_OUTBOX_PAGE_SIZE,
  NOTIFICATION_RECIPIENT_MAX_LENGTH,
  NOTIFICATION_RETRY_REASON_MAX_LENGTH,
  NOTIFICATION_STATUSES,
  NOTIFICATION_STATUS_LABELS,
  NOTIFICATION_STATUS_TONES,
  NOTIFICATION_TEMPLATE_MAX_LENGTH,
  NOTIFICATION_TYPES,
  NOTIFICATION_TYPE_LABELS,
  buildNotificationListQuery,
  formatNotificationDateTime,
  formatNotificationPayload,
  isNotificationId,
  normalizeNotification,
  normalizeNotificationSummary,
  notificationChannelLabel,
  notificationDateFilterToIso,
  notificationDateTimeLocalValue,
  notificationErrorMessage,
  notificationFiltersFromQuery,
  notificationStatusLabel,
  notificationStatusTone,
  notificationTypeLabel,
  validateNotificationListQuery,
  validateNotificationRetryInput,
} from '../../lib/notification-outbox.js';

const BOOKING_ID = 'a'.repeat(24);
const USER_ID = 'b'.repeat(24);
const NOTIFICATION_ID = 'c'.repeat(24);

const RAW_NOTIFICATION = {
  _id: NOTIFICATION_ID,
  type: 'booking.confirmed',
  channel: 'email',
  recipient: 'Jane@Example.com',
  template: 'booking-confirmed',
  payload: { bookingId: BOOKING_ID, name: 'Jane' },
  locale: 'en',
  respectPreferences: false,
  status: 'failed',
  attempts: 3,
  maxAttempts: 5,
  nextAttemptAt: '2026-12-01T10:00:00.000Z',
  lockedAt: null,
  lockId: 'lock-1',
  sentAt: null,
  lastError: 'SMTP 550 mailbox unavailable',
  retryCount: 1,
  lastRetryAt: '2026-12-01T09:00:00.000Z',
  dedupeKey: 'booking-confirmed:booking:1',
  booking: {
    _id: BOOKING_ID,
    status: 'confirmed',
    paymentStatus: 'paid',
    totalPriceMinor: '125000',
    currency: 'USD',
    departureDate: '2026-12-20T00:00:00.000Z',
  },
  user: {
    _id: USER_ID,
    username: 'jane',
    email: 'jane@example.com',
    role: 'user',
  },
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

test('notification list validation applies defaults and mirrors the API filters', () => {
  const defaults = validateNotificationListQuery({});

  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    page: 1,
    limit: NOTIFICATION_OUTBOX_PAGE_SIZE,
  });
  assert.equal(NOTIFICATION_OUTBOX_PAGE_SIZE, 25);
  assert.equal(NOTIFICATION_OUTBOX_MAX_PAGE_SIZE, 100);
  assert.deepEqual(NOTIFICATION_STATUSES, [
    'pending',
    'processing',
    'sent',
    'failed',
    'skipped',
  ]);
  assert.deepEqual(NOTIFICATION_CHANNELS, ['email', 'sms', 'whatsapp']);
  assert.deepEqual(EMPTY_NOTIFICATION_FILTERS, {
    status: '',
    type: '',
    channel: '',
    template: '',
    recipient: '',
    booking: '',
    user: '',
    from: '',
    to: '',
  });
  assert.deepEqual(NOTIFICATION_FILTER_KEYS, [
    'status',
    'type',
    'channel',
    'template',
    'recipient',
    'booking',
    'user',
    'from',
    'to',
  ]);

  const from = '2026-12-01T00:00:00.000Z';
  const to = '2026-12-15T00:00:00+02:00';
  const filters = validateNotificationListQuery({
    status: 'failed',
    type: ' booking.confirmed ',
    channel: 'whatsapp',
    template: ' booking-confirmed ',
    recipient: ' Jane@Example.com ',
    booking: ` ${BOOKING_ID} `,
    user: ` ${USER_ID} `,
    from,
    to,
    page: '2',
    limit: '100',
    unexpected: 'ignored',
  });

  assert.equal(filters.valid, true);
  assert.deepEqual(filters.value, {
    status: 'failed',
    type: 'booking.confirmed',
    channel: 'whatsapp',
    template: 'booking-confirmed',
    recipient: 'Jane@Example.com',
    booking: BOOKING_ID,
    user: USER_ID,
    from,
    to: '2026-12-14T22:00:00.000Z',
    page: 2,
    limit: 100,
  });

  const params = new URLSearchParams(buildNotificationListQuery(filters.value));

  assert.equal(params.get('status'), 'failed');
  assert.equal(params.get('type'), 'booking.confirmed');
  assert.equal(params.get('channel'), 'whatsapp');
  assert.equal(params.get('template'), 'booking-confirmed');
  assert.equal(params.get('recipient'), 'Jane@Example.com');
  assert.equal(params.get('booking'), BOOKING_ID);
  assert.equal(params.get('user'), USER_ID);
  assert.equal(params.get('from'), from);
  assert.equal(params.get('to'), '2026-12-14T22:00:00.000Z');
  assert.equal(params.get('page'), '2');
  assert.equal(params.get('limit'), '100');
  assert.equal(params.has('unexpected'), false);

  const defaultsQuery = new URLSearchParams(buildNotificationListQuery({}));

  assert.equal(defaultsQuery.get('page'), '1');
  assert.equal(defaultsQuery.get('limit'), String(NOTIFICATION_OUTBOX_PAGE_SIZE));
  for (const key of NOTIFICATION_FILTER_KEYS) {
    assert.equal(defaultsQuery.has(key), false, key);
  }

  const blankFilters = new URLSearchParams(
    buildNotificationListQuery({
      ...EMPTY_NOTIFICATION_FILTERS,
      status: ' ',
      page: 1,
      limit: 25,
    })
  );

  assert.equal(blankFilters.has('status'), false);

  // Express query values can be repeated; the validator uses the first value.
  const repeated = validateNotificationListQuery({
    status: ['sent', 'failed'],
    page: ['3', '4'],
  });

  assert.equal(repeated.valid, true);
  assert.equal(repeated.value.status, 'sent');
  assert.equal(repeated.value.page, 3);
});

test('notification list validation accepts ISO, date-only and datetime-local bounds', () => {
  const dateOnly = validateNotificationListQuery({
    from: '2026-12-01',
    to: '2026-12-31',
  });

  assert.equal(dateOnly.valid, true);
  assert.equal(dateOnly.value.from, '2026-12-01T00:00:00.000Z');
  assert.equal(dateOnly.value.to, '2026-12-31T00:00:00.000Z');

  const local = validateNotificationListQuery({
    from: '2026-12-01T10:30',
  });

  assert.equal(local.valid, true);
  assert.equal(local.value.from, new Date('2026-12-01T10:30').toISOString());

  assert.equal(
    notificationDateFilterToIso('2026-12-01T00:00:00.000Z'),
    '2026-12-01T00:00:00.000Z'
  );
  assert.equal(
    notificationDateFilterToIso('2026-12-01T02:00:00+02:00'),
    '2026-12-01T00:00:00.000Z'
  );
  assert.equal(notificationDateFilterToIso('2026-12-01'), '2026-12-01T00:00:00.000Z');
  assert.equal(notificationDateFilterToIso(new Date('2026-12-01T00:00:00Z')), '2026-12-01T00:00:00.000Z');
  assert.equal(notificationDateFilterToIso(''), '');
  assert.equal(notificationDateFilterToIso(null), '');
  assert.equal(notificationDateFilterToIso(42), '');
  assert.equal(notificationDateFilterToIso('not-a-date'), '');
  assert.equal(notificationDateFilterToIso('2026-02-30'), '');
  assert.equal(notificationDateFilterToIso('2026-02-30T10:00'), '');
  assert.equal(notificationDateFilterToIso('2026-13-01T10:00:00.000Z'), '');
});

test('notification list validation rejects malformed and out-of-range filters', () => {
  const cases = [
    [{ status: 'archived' }, 'status'],
    [{ channel: 'push' }, 'channel'],
    [{ booking: 'not-an-id' }, 'booking'],
    [{ booking: 'a'.repeat(23) }, 'booking'],
    [{ booking: 'g'.repeat(24) }, 'booking'],
    [{ user: 'not-an-id' }, 'user'],
    [{ user: 'b'.repeat(25) }, 'user'],
    [{ from: 'not-a-date' }, 'from'],
    [{ from: '2026-02-30' }, 'from'],
    [{ to: '2026-13-01T10:00:00.000Z' }, 'to'],
    [{ page: '0' }, 'page'],
    [{ page: '1.5' }, 'page'],
    [{ page: 'abc' }, 'page'],
    [{ limit: '0' }, 'limit'],
    [{ limit: '101' }, 'limit'],
    [{ limit: 'ten' }, 'limit'],
    [{ type: 'a'.repeat(101) }, 'type'],
    [{ template: 'a'.repeat(121) }, 'template'],
    [{ recipient: 'a'.repeat(255) }, 'recipient'],
  ];

  for (const [input, key] of cases) {
    const result = validateNotificationListQuery(input);

    assert.equal(result.valid, false, JSON.stringify(input));
    assert.ok(result.errors[key], `${key} should have an error for ${JSON.stringify(input)}`);
  }

  assert.equal(NOTIFICATION_TEMPLATE_MAX_LENGTH, 120);
  assert.equal(NOTIFICATION_RECIPIENT_MAX_LENGTH, 254);

  const atLimit = validateNotificationListQuery({
    type: 'x'.repeat(100),
    template: 't'.repeat(120),
    recipient: 'r'.repeat(254),
  });

  assert.equal(atLimit.valid, true);
});

test('URL query shortcuts initialise the outbox filters and ignore invalid values', () => {
  const initial = notificationFiltersFromQuery({
    status: 'failed',
    channel: 'email',
    template: ' booking-confirmed ',
    booking: BOOKING_ID,
    page: '4',
    notice: 'ignored',
  });

  assert.deepEqual(initial, {
    ...EMPTY_NOTIFICATION_FILTERS,
    status: 'failed',
    channel: 'email',
    template: 'booking-confirmed',
    booking: BOOKING_ID,
  });

  const forgiving = notificationFiltersFromQuery({
    status: 'bogus',
    channel: 'push',
    booking: 'not-an-id',
    recipient: ' jane@example.com ',
  });

  assert.deepEqual(forgiving, {
    ...EMPTY_NOTIFICATION_FILTERS,
    recipient: 'jane@example.com',
  });

  const withDates = notificationFiltersFromQuery({
    from: '2026-12-01T10:30',
    to: '2026-12-02T11:45',
  });

  assert.equal(withDates.from, '2026-12-01T10:30');
  assert.equal(withDates.to, '2026-12-02T11:45');
  assert.equal(
    notificationFiltersFromQuery({ from: '2026-02-30' }).from,
    ''
  );
  assert.deepEqual(
    notificationFiltersFromQuery(null),
    EMPTY_NOTIFICATION_FILTERS
  );

  assert.equal(notificationDateTimeLocalValue(''), '');
  assert.equal(notificationDateTimeLocalValue('not-a-date'), '');
  assert.equal(
    notificationDateTimeLocalValue('2026-12-01T10:30'),
    '2026-12-01T10:30'
  );
  assert.match(
    notificationDateTimeLocalValue('2026-12-01T10:30:00.000Z'),
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/
  );

  const iso = notificationDateFilterToIso(
    notificationFiltersFromQuery({
      from: '2026-12-01T10:30',
    }).from
  );

  assert.equal(iso, new Date('2026-12-01T10:30').toISOString());
});

test('notification retry validation trims an optional reason capped at 1000 characters', () => {
  assert.equal(NOTIFICATION_RETRY_REASON_MAX_LENGTH, 1000);

  for (const input of [{}, { reason: undefined }, { reason: null }, { reason: '' }, { reason: '   ' }]) {
    const result = validateNotificationRetryInput(input);

    assert.equal(result.valid, true, JSON.stringify(input));
    assert.deepEqual(result.value, { reason: null });
  }

  const trimmed = validateNotificationRetryInput({
    reason: '  Provider outage  ',
    unexpected: 'ignored',
  });

  assert.equal(trimmed.valid, true);
  assert.deepEqual(trimmed.value, { reason: 'Provider outage' });

  const atLimit = validateNotificationRetryInput({
    reason: 'r'.repeat(NOTIFICATION_RETRY_REASON_MAX_LENGTH),
  });

  assert.equal(atLimit.valid, true);
  assert.equal(atLimit.value.reason.length, NOTIFICATION_RETRY_REASON_MAX_LENGTH);

  const tooLong = validateNotificationRetryInput({
    reason: 'r'.repeat(NOTIFICATION_RETRY_REASON_MAX_LENGTH + 1),
  });

  assert.equal(tooLong.valid, false);
  assert.equal(
    tooLong.errors.reason,
    'Keep the reason to 1000 characters or fewer'
  );

  for (const reason of [42, {}, [], true]) {
    const result = validateNotificationRetryInput({ reason });

    assert.equal(result.valid, false, JSON.stringify(reason));
    assert.ok(result.errors.reason);
  }
});

test('normalizeNotification accepts raw mongoose documents and serialized entities', () => {
  const notification = normalizeNotification(RAW_NOTIFICATION);

  assert.equal(notification.id, NOTIFICATION_ID);
  assert.equal(notification.type, 'booking.confirmed');
  assert.equal(notification.channel, 'email');
  assert.equal(notification.recipient, 'Jane@Example.com');
  assert.equal(notification.template, 'booking-confirmed');
  assert.deepEqual(notification.payload, {
    bookingId: BOOKING_ID,
    name: 'Jane',
  });
  assert.equal(notification.locale, 'en');
  assert.equal(notification.respectPreferences, false);
  assert.equal(notification.status, 'failed');
  assert.equal(notification.attempts, 3);
  assert.equal(notification.maxAttempts, 5);
  assert.equal(notification.nextAttemptAt, '2026-12-01T10:00:00.000Z');
  assert.equal(notification.lockedAt, null);
  assert.equal(notification.lockId, 'lock-1');
  assert.equal(notification.sentAt, null);
  assert.equal(notification.lastError, 'SMTP 550 mailbox unavailable');
  assert.equal(notification.retryCount, 1);
  assert.equal(notification.lastRetryAt, '2026-12-01T09:00:00.000Z');
  assert.equal(notification.dedupeKey, 'booking-confirmed:booking:1');
  assert.equal(notification.createdAt, '2026-12-01T08:00:00.000Z');
  assert.equal(notification.updatedAt, '2026-12-01T10:00:00.000Z');
  assert.deepEqual(notification.booking, {
    id: BOOKING_ID,
    status: 'confirmed',
    paymentStatus: 'paid',
    departureDate: '2026-12-20T00:00:00.000Z',
    totalPriceMinor: 125000,
    currency: 'USD',
  });
  assert.deepEqual(notification.user, {
    id: USER_ID,
    username: 'jane',
    email: 'jane@example.com',
    role: 'user',
  });

  const serialized = normalizeNotification({
    id: NOTIFICATION_ID,
    type: 'system.generic',
    channel: 'sms',
    recipient: '+263771000000',
    template: 'otp',
    status: 'pending',
    booking: BOOKING_ID,
    user: USER_ID,
    attempts: '2',
    maxAttempts: '4',
    retryCount: '0',
    respectPreferences: undefined,
    nextAttemptAt: 'not-a-date',
    lastError: null,
    payload: undefined,
    createdAt: undefined,
  });

  assert.equal(serialized.id, NOTIFICATION_ID);
  assert.equal(serialized.status, 'pending');
  assert.equal(serialized.channel, 'sms');
  assert.equal(serialized.payload, null);
  assert.equal(serialized.respectPreferences, null);
  assert.equal(serialized.attempts, 2);
  assert.equal(serialized.maxAttempts, 4);
  assert.equal(serialized.retryCount, 0);
  assert.equal(serialized.nextAttemptAt, null);
  assert.equal(serialized.createdAt, null);
  assert.equal(serialized.updatedAt, null);
  assert.equal(serialized.lastError, null);
  assert.deepEqual(serialized.booking, {
    id: BOOKING_ID,
    status: null,
    paymentStatus: null,
    departureDate: null,
    totalPriceMinor: null,
    currency: null,
  });
  assert.deepEqual(serialized.user, {
    id: USER_ID,
    username: null,
    email: null,
    role: null,
  });

  const defaults = normalizeNotification({});

  assert.equal(defaults.id, '');
  assert.equal(defaults.status, 'pending');
  assert.equal(defaults.attempts, 0);
  assert.equal(defaults.maxAttempts, null);
  assert.equal(defaults.retryCount, 0);
  assert.equal(defaults.booking.id, null);
  assert.equal(defaults.user.id, null);

  // BSON ObjectIds expose toHexString(); prefer it when there is no plain id.
  const objectId = {
    toHexString: () => NOTIFICATION_ID,
  };
  const bson = normalizeNotification({
    _id: objectId,
    booking: { toHexString: () => BOOKING_ID },
    user: { toHexString: () => USER_ID },
  });

  assert.equal(bson.id, NOTIFICATION_ID);
  assert.equal(bson.booking.id, BOOKING_ID);
  assert.equal(bson.user.id, USER_ID);

  // A missing payload stays null; an explicit JSON value is preserved.
  assert.deepEqual(normalizeNotification({ id: NOTIFICATION_ID, payload: [] }).payload, []);
  assert.equal(normalizeNotification({ id: NOTIFICATION_ID, payload: 'text' }).payload, 'text');
});

test('status labels, tones, types, channels and summary counts drive consistent UI copy', () => {
  for (const status of NOTIFICATION_STATUSES) {
    assert.ok(NOTIFICATION_STATUS_LABELS[status]);
    assert.ok(NOTIFICATION_STATUS_TONES[status]);
    assert.equal(notificationStatusLabel(status), NOTIFICATION_STATUS_LABELS[status]);
    assert.equal(notificationStatusTone(status), NOTIFICATION_STATUS_TONES[status]);
  }

  assert.equal(NOTIFICATION_STATUS_LABELS.failed, 'Failed');
  assert.equal(NOTIFICATION_STATUS_TONES.failed, 'danger');
  assert.equal(NOTIFICATION_STATUS_TONES.sent, 'positive');
  assert.equal(notificationStatusLabel('custom'), 'custom');
  assert.equal(notificationStatusLabel(null), 'Notification');
  assert.equal(notificationStatusTone('custom'), 'neutral');
  assert.equal(notificationStatusTone(undefined), 'neutral');

  assert.deepEqual(NOTIFICATION_TYPES, [
    'booking.created',
    'booking.confirmed',
    'booking.cancelled',
    'booking.refunded',
    'booking.reminder',
    'booking.review_request',
    'support.ticket_received',
    'support.reply',
    'gift_card.purchased',
    'announcement',
    'system.generic',
  ]);

  for (const type of NOTIFICATION_TYPES) {
    assert.ok(NOTIFICATION_TYPE_LABELS[type], type);
    assert.equal(notificationTypeLabel(type), NOTIFICATION_TYPE_LABELS[type]);
  }

  assert.equal(notificationTypeLabel('booking.created'), 'Booking created');
  assert.equal(notificationTypeLabel('custom.event'), 'custom.event');
  assert.equal(notificationTypeLabel(null), 'Notification');

  for (const channel of NOTIFICATION_CHANNELS) {
    assert.ok(NOTIFICATION_CHANNEL_LABELS[channel]);
    assert.equal(notificationChannelLabel(channel), NOTIFICATION_CHANNEL_LABELS[channel]);
  }

  assert.equal(NOTIFICATION_CHANNEL_LABELS.sms, 'SMS');
  assert.equal(NOTIFICATION_CHANNEL_LABELS.whatsapp, 'WhatsApp');
  assert.equal(notificationChannelLabel('push'), 'push');
  assert.equal(notificationChannelLabel(null), '—');

  assert.deepEqual(normalizeNotificationSummary(null), {
    pending: 0,
    processing: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
  });
  assert.deepEqual(
    normalizeNotificationSummary({ sent: 4, failed: '2', pending: -1, bogus: 99 }),
    { pending: 0, processing: 0, sent: 4, failed: 2, skipped: 0 }
  );
  assert.deepEqual(
    Object.keys(normalizeNotificationSummary({ sent: 1 })),
    NOTIFICATION_STATUSES
  );
});

test('notification id guard, timestamp formatting and payload serialization handle edge cases', () => {
  assert.equal(isNotificationId(NOTIFICATION_ID), true);
  assert.equal(isNotificationId(NOTIFICATION_ID.toUpperCase()), true);

  for (const value of ['', 'nope', 'a'.repeat(23), 'a'.repeat(25), null, undefined, 42]) {
    assert.equal(isNotificationId(value), false, String(value));
  }

  assert.equal(formatNotificationDateTime(null), '—');
  assert.equal(formatNotificationDateTime(''), '—');
  assert.equal(formatNotificationDateTime('not-a-date'), '—');
  assert.match(
    formatNotificationDateTime('2026-12-01T10:00:00.000Z'),
    /2026/
  );

  assert.equal(formatNotificationPayload(null), '');
  assert.equal(formatNotificationPayload(undefined), '');
  assert.equal(formatNotificationPayload({}), '{}');
  assert.equal(
    formatNotificationPayload({ bookingId: BOOKING_ID }),
    JSON.stringify({ bookingId: BOOKING_ID }, null, 2)
  );
  assert.equal(formatNotificationPayload('text'), '"text"');

  const circular = {};
  circular.self = circular;
  assert.equal(formatNotificationPayload(circular), '');
});

test('error copy covers every canonical notification failure and keeps fallbacks', () => {
  const expectations = {
    NOTIFICATION_NOT_FOUND: /no longer exists/,
    NOTIFICATION_NOT_RETRYABLE: /Only failed deliveries can be retried/,
    VALIDATION_ERROR: /Check the highlighted fields/,
    IDEMPOTENCY_KEY_REUSED: /already submitted with different details/,
    IDEMPOTENCY_IN_PROGRESS: /already being processed/,
    IDEMPOTENCY_KEY_INVALID: /could not safely submit this retry/,
  };

  for (const [code, pattern] of Object.entries(expectations)) {
    const message = notificationErrorMessage(code);

    assert.match(message, pattern);
    assert.equal(notificationErrorMessage({ errorCode: code }), message);
    assert.equal(notificationErrorMessage({ code }), message);
    assert.notEqual(message, code);
  }

  assert.equal(
    notificationErrorMessage('UNKNOWN_CODE', 'A local fallback.'),
    'A local fallback.'
  );
  assert.equal(
    notificationErrorMessage({ message: 'Upstream message' }),
    'Upstream message'
  );
  assert.equal(
    notificationErrorMessage({ errorCode: 'UNKNOWN', message: 'Upstream message' }),
    'Upstream message'
  );
  assert.match(notificationErrorMessage(null), /notification request/);
  assert.match(notificationErrorMessage('UNKNOWN'), /notification request/);
});
