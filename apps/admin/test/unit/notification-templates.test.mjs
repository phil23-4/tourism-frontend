import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_TEMPLATE_PAYLOAD,
  EMPTY_NOTIFICATION_TEMPLATE_FORM,
  NOTIFICATION_TEMPLATE_CHANNELS,
  NOTIFICATION_TEMPLATE_CHANNEL_LABELS,
  NOTIFICATION_TEMPLATE_MAX_PAGE_SIZE,
  NOTIFICATION_TEMPLATE_PAGE_SIZE,
  NOTIFICATION_TEMPLATE_STATUS_LABELS,
  NOTIFICATION_TEMPLATE_STATUS_TONES,
  buildNotificationTemplateListQuery,
  formatNotificationTemplateDateTime,
  isNotificationTemplateId,
  normalizeNotificationTemplate,
  normalizeNotificationTemplatePreview,
  normalizeQueuedNotification,
  notificationTemplateChannelLabel,
  notificationTemplateErrorMessage,
  notificationTemplateStatusLabel,
  notificationTemplateToFormValues,
  parseTemplatePayload,
  parseTemplateVariables,
  validateNotificationTemplateForm,
  validateNotificationTemplateListQuery,
  validateNotificationTemplatePreview,
  validateNotificationTemplateResend,
  validateNotificationTemplateUpdate,
} from '../../lib/notification-templates.js';

const TEMPLATE_ID = 'a'.repeat(24);
const USER_ID = 'b'.repeat(24);

function validForm(overrides = {}) {
  return {
    ...EMPTY_NOTIFICATION_TEMPLATE_FORM,
    key: 'booking.confirmation',
    channel: 'email',
    locale: 'en',
    subject: 'Hello {{customerName}}',
    text: 'Your booking {{bookingReference}} is confirmed.',
    html: '<p>Hi {{customerName}}</p>',
    variables: 'customerName, booking.reference',
    ...overrides,
  };
}

test('template list validator applies defaults and mirrors the API filters', () => {
  const defaults = validateNotificationTemplateListQuery({});

  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    page: 1,
    limit: NOTIFICATION_TEMPLATE_PAGE_SIZE,
  });
  assert.equal(NOTIFICATION_TEMPLATE_PAGE_SIZE, 25);
  assert.equal(NOTIFICATION_TEMPLATE_MAX_PAGE_SIZE, 100);

  const filters = validateNotificationTemplateListQuery({
    key: '  booking.confirmation  ',
    channel: 'whatsapp',
    locale: ' pt-BR ',
    status: 'archived',
    page: '3',
    limit: '100',
  });

  assert.equal(filters.valid, true);
  assert.deepEqual(filters.value, {
    key: 'booking.confirmation',
    channel: 'whatsapp',
    locale: 'pt-BR',
    status: 'archived',
    page: 3,
    limit: 100,
  });

  // URL query values arrive as arrays on some Next.js routes.
  const arrayValues = validateNotificationTemplateListQuery({
    channel: ['email', 'sms'],
    status: ['draft'],
  });
  assert.equal(arrayValues.valid, true);
  assert.equal(arrayValues.value.channel, 'email');
  assert.equal(arrayValues.value.status, 'draft');
});

test('template list validator rejects invalid filters and page sizes', () => {
  assert.ok(validateNotificationTemplateListQuery({ channel: 'push' }).errors.channel);
  assert.ok(validateNotificationTemplateListQuery({ status: 'live' }).errors.status);
  assert.ok(validateNotificationTemplateListQuery({ page: '0' }).errors.page);
  assert.ok(validateNotificationTemplateListQuery({ page: '1.5' }).errors.page);
  assert.ok(validateNotificationTemplateListQuery({ limit: '0' }).errors.limit);
  assert.ok(validateNotificationTemplateListQuery({ limit: '101' }).errors.limit);
  assert.ok(
    validateNotificationTemplateListQuery({ key: 'k'.repeat(121) }).errors.key
  );
  assert.ok(
    validateNotificationTemplateListQuery({ locale: 'l'.repeat(21) }).errors.locale
  );

  const invalid = validateNotificationTemplateListQuery({ channel: 'push' });
  assert.equal(invalid.valid, false);
  assert.equal(invalid.value.channel, undefined);
  assert.equal(invalid.value.status, undefined);
});

test('list query builder sends only page, limit and provided filters', () => {
  const defaults = buildNotificationTemplateListQuery({});
  const defaultUrl = new URL(`http://localhost/?${defaults}`);

  assert.equal(defaultUrl.searchParams.get('page'), '1');
  assert.equal(defaultUrl.searchParams.get('limit'), '25');
  assert.equal(defaultUrl.searchParams.has('key'), false);
  assert.equal(defaultUrl.searchParams.has('channel'), false);

  const query = buildNotificationTemplateListQuery({
    key: 'booking.confirmation',
    channel: 'sms',
    locale: 'sn',
    status: 'published',
    page: 2,
    limit: 10,
  });
  const url = new URL(`http://localhost/?${query}`);

  assert.equal(url.pathname, '/');
  assert.equal(url.searchParams.get('key'), 'booking.confirmation');
  assert.equal(url.searchParams.get('channel'), 'sms');
  assert.equal(url.searchParams.get('locale'), 'sn');
  assert.equal(url.searchParams.get('status'), 'published');
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');
});

test('create validator trims fields, applies defaults and parses variables', () => {
  const result = validateNotificationTemplateForm({
    key: '  booking.confirmation  ',
    channel: 'email',
    locale: '   ',
    subject: '  Hello {{customerName}}  ',
    text: '  Keep this spacing  ',
    html: '   ',
    variables: ' customerName, booking.reference , ',
    ignored: 'never forwarded',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    key: 'booking.confirmation',
    channel: 'email',
    locale: 'en',
    subject: 'Hello {{customerName}}',
    text: '  Keep this spacing  ',
    html: null,
    variables: ['customerName', 'booking.reference'],
  });
  assert.deepEqual(Object.keys(result.value).sort(), [
    'channel',
    'html',
    'key',
    'locale',
    'subject',
    'text',
    'variables',
  ]);
});

test('create validator accepts every channel and nullable optional fields', () => {
  for (const channel of NOTIFICATION_TEMPLATE_CHANNELS) {
    const result = validateNotificationTemplateForm(
      validForm({
        channel,
        subject: null,
        html: null,
        variables: '',
      })
    );

    assert.equal(result.valid, true, channel);
    assert.equal(result.value.channel, channel);
    assert.equal(result.value.subject, null);
    assert.equal(result.value.html, null);
    assert.deepEqual(result.value.variables, []);
  }

  const trimmedSubject = validateNotificationTemplateForm(
    validForm({ subject: '   ' })
  );
  assert.equal(trimmedSubject.valid, true);
  assert.equal(trimmedSubject.value.subject, null);
});

test('create validator rejects keys that do not match the API pattern', () => {
  const invalidKeys = [
    '',
    '   ',
    123,
    null,
    '.leading.dot',
    '-leading-hyphen',
    '_leading-underscore',
    'has space',
    'has/slash',
    'has:colon',
    'k'.repeat(121),
  ];

  for (const key of invalidKeys) {
    const result = validateNotificationTemplateForm(validForm({ key }));
    assert.equal(result.valid, false, JSON.stringify(key));
    assert.ok(result.errors.key, JSON.stringify(key));
    assert.equal(result.value.key, undefined);
  }

  const validKeys = [
    'booking.confirmation',
    'booking_confirmation',
    'booking-confirmation',
    'BookingConfirmation2',
    'a',
    'k'.repeat(120),
  ];

  for (const key of validKeys) {
    const result = validateNotificationTemplateForm(validForm({ key }));
    assert.equal(result.valid, true, key);
    assert.equal(result.value.key, key);
  }
});

test('create validator rejects invalid channels, locales and content lengths', () => {
  assert.ok(
    validateNotificationTemplateForm(validForm({ channel: 'push' })).errors.channel
  );
  assert.ok(
    validateNotificationTemplateForm(validForm({ channel: '' })).errors.channel
  );

  for (const locale of ['english', 'e', 'en_US', 'en-', '123']) {
    const result = validateNotificationTemplateForm(validForm({ locale }));
    assert.equal(result.valid, false, locale);
    assert.ok(result.errors.locale, locale);
  }

  for (const locale of ['en', 'sn', 'pt-BR', 'eng', 'zh-Hant']) {
    const result = validateNotificationTemplateForm(validForm({ locale }));
    assert.equal(result.valid, true, locale);
    assert.equal(result.value.locale, locale);
  }

  assert.ok(
    validateNotificationTemplateForm(validForm({ subject: 's'.repeat(301) })).errors
      .subject
  );
  assert.equal(
    validateNotificationTemplateForm(validForm({ subject: 's'.repeat(300) })).valid,
    true
  );
  assert.ok(validateNotificationTemplateForm(validForm({ text: '' })).errors.text);
  assert.ok(
    validateNotificationTemplateForm(validForm({ text: '   ' })).errors.text
  );
  assert.ok(
    validateNotificationTemplateForm(validForm({ text: 't'.repeat(50001) })).errors
      .text
  );
  assert.equal(
    validateNotificationTemplateForm(validForm({ text: 't'.repeat(50000) })).valid,
    true
  );
  assert.ok(
    validateNotificationTemplateForm(validForm({ html: 'h'.repeat(200001) })).errors
      .html
  );
  assert.equal(
    validateNotificationTemplateForm(validForm({ html: 'h'.repeat(200000) })).valid,
    true
  );
});

test('variable parser accepts comma or newline lists and rejects bad names', () => {
  assert.deepEqual(parseTemplateVariables('a, b.c, d_e'), {
    variables: ['a', 'b.c', 'd_e'],
    error: '',
  });
  assert.deepEqual(parseTemplateVariables('a\nb.c'), {
    variables: ['a', 'b.c'],
    error: '',
  });
  assert.deepEqual(parseTemplateVariables(['a', ' b.c ']), {
    variables: ['a', 'b.c'],
    error: '',
  });
  assert.deepEqual(parseTemplateVariables(''), { variables: [], error: '' });
  assert.deepEqual(parseTemplateVariables(undefined), {
    variables: [],
    error: '',
  });
  assert.deepEqual(parseTemplateVariables('a,,b,'), {
    variables: ['a', 'b'],
    error: '',
  });

  const invalid = validateNotificationTemplateForm(
    validForm({ variables: 'customerName, bad variable' })
  );
  assert.equal(invalid.valid, false);
  assert.match(invalid.errors.variables, /not a valid variable name/);

  const duplicate = validateNotificationTemplateForm(
    validForm({ variables: 'customerName, customerName' })
  );
  assert.equal(duplicate.valid, false);
  assert.match(duplicate.errors.variables, /duplicate variable/);

  const tooLong = validateNotificationTemplateForm(
    validForm({ variables: 'v'.repeat(101) })
  );
  assert.equal(tooLong.valid, false);
  assert.match(tooLong.errors.variables, /100 characters or fewer/);

  const nonStringArray = parseTemplateVariables(['ok', 4]);
  assert.ok(nonStringArray.error);
});

test('update validator forwards only provided fields and never identity fields', () => {
  const onlySubject = validateNotificationTemplateUpdate({
    subject: '  Updated  ',
    key: 'changed.key',
    channel: 'sms',
    locale: 'fr',
  });
  assert.equal(onlySubject.valid, true);
  assert.deepEqual(onlySubject.value, { subject: 'Updated' });

  const clearOptional = validateNotificationTemplateUpdate({
    subject: null,
    html: null,
    variables: [],
  });
  assert.equal(clearOptional.valid, true);
  assert.deepEqual(clearOptional.value, {
    subject: null,
    html: null,
    variables: [],
  });

  const updateVariables = validateNotificationTemplateUpdate({
    variables: 'customerName, booking.reference',
  });
  assert.equal(updateVariables.valid, true);
  assert.deepEqual(updateVariables.value, {
    variables: ['customerName', 'booking.reference'],
  });

  const noFields = validateNotificationTemplateUpdate({});
  assert.equal(noFields.valid, false);
  assert.ok(noFields.errors._form);

  const onlyIgnored = validateNotificationTemplateUpdate({ key: 'new.key' });
  assert.equal(onlyIgnored.valid, false);
  assert.ok(onlyIgnored.errors._form);

  assert.ok(
    validateNotificationTemplateUpdate({ text: '' }).errors.text
  );
  assert.ok(
    validateNotificationTemplateUpdate({ subject: 's'.repeat(301) }).errors.subject
  );
  assert.ok(
    validateNotificationTemplateUpdate({ variables: 'bad name' }).errors.variables
  );
});

test('form values convert stored nulls and variable arrays for editing', () => {
  const values = notificationTemplateToFormValues({
    key: 'booking.confirmation',
    channel: 'sms',
    locale: 'sn',
    subject: null,
    text: 'Hello',
    html: null,
    variables: ['customerName', 'booking.reference'],
  });

  assert.deepEqual(values, {
    key: 'booking.confirmation',
    channel: 'sms',
    locale: 'sn',
    subject: '',
    text: 'Hello',
    html: '',
    variables: 'customerName, booking.reference',
  });

  assert.equal(notificationTemplateToFormValues(null).channel, 'email');
  assert.equal(notificationTemplateToFormValues(null).locale, 'en');
});

test('payload JSON parser defaults empty input to an object and rejects non-objects', () => {
  assert.deepEqual(parseTemplatePayload(''), { valid: true, errors: {}, value: {} });
  assert.deepEqual(parseTemplatePayload('   '), {
    valid: true,
    errors: {},
    value: {},
  });
  assert.deepEqual(parseTemplatePayload(undefined), {
    valid: true,
    errors: {},
    value: {},
  });
  assert.deepEqual(parseTemplatePayload(null), {
    valid: true,
    errors: {},
    value: {},
  });

  const parsed = parseTemplatePayload(
    '{"customerName":"traveller","nested":{"count":2}}'
  );
  assert.equal(parsed.valid, true);
  assert.deepEqual(parsed.value, {
    customerName: 'traveller',
    nested: { count: 2 },
  });

  assert.equal(parseTemplatePayload({ customerName: 'traveller' }).valid, true);
  assert.equal(parseTemplatePayload('{"a":').valid, false);
  assert.ok(parseTemplatePayload('{"a":').errors.payload);
  assert.equal(parseTemplatePayload('[]').valid, false);
  assert.equal(parseTemplatePayload('"text"').valid, false);
  assert.equal(parseTemplatePayload('4').valid, false);
  assert.equal(parseTemplatePayload('null').valid, false);
  assert.ok(parseTemplatePayload('[]').errors.payload);
});

test('preview validator defaults the payload and rejects non-objects', () => {
  assert.deepEqual(validateNotificationTemplatePreview({}), {
    valid: true,
    errors: {},
    value: { payload: {} },
  });
  assert.deepEqual(
    validateNotificationTemplatePreview({ payload: { customerName: 'Ada' } }).value,
    { payload: { customerName: 'Ada' } }
  );
  assert.equal(
    validateNotificationTemplatePreview({ payload: null }).valid,
    true
  );
  assert.equal(
    validateNotificationTemplatePreview({ payload: '{"a":1}' }).valid,
    false
  );
  assert.ok(
    validateNotificationTemplatePreview({ payload: [] }).errors.payload
  );
});

test('resend validator enforces recipient length, channel email and object payload', () => {
  const valid = validateNotificationTemplateResend({
    recipient: '  traveller@example.com  ',
    payload: { customerName: 'Ada' },
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value, {
    recipient: 'traveller@example.com',
    payload: { customerName: 'Ada' },
  });

  const defaults = validateNotificationTemplateResend({
    recipient: '+263771234567',
  });
  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    recipient: '+263771234567',
    payload: {},
  });

  assert.ok(validateNotificationTemplateResend({}).errors.recipient);
  assert.ok(validateNotificationTemplateResend({ recipient: 12345 }).errors.recipient);
  assert.ok(validateNotificationTemplateResend({ recipient: 'ab' }).errors.recipient);
  assert.ok(
    validateNotificationTemplateResend({ recipient: 'r'.repeat(255) }).errors.recipient
  );

  // Non-email channels allow arbitrary 3-254 character recipients.
  assert.equal(
    validateNotificationTemplateResend(
      { recipient: '+263771234567' },
      { channel: 'sms' }
    ).valid,
    true
  );

  const invalidEmail = validateNotificationTemplateResend(
    { recipient: 'not-an-email' },
    { channel: 'email' }
  );
  assert.equal(invalidEmail.valid, false);
  assert.match(invalidEmail.errors.recipient, /valid email address/);

  assert.ok(
    validateNotificationTemplateResend({
      recipient: 'traveller@example.com',
      payload: 'nope',
    }).errors.payload
  );
});

test('status, channel and error labels cover every API value', () => {
  assert.deepEqual(NOTIFICATION_TEMPLATE_STATUS_LABELS, {
    draft: 'Draft',
    published: 'Published',
    archived: 'Archived',
  });
  assert.deepEqual(NOTIFICATION_TEMPLATE_STATUS_TONES, {
    draft: 'warning',
    published: 'positive',
    archived: 'neutral',
  });
  assert.deepEqual(NOTIFICATION_TEMPLATE_CHANNEL_LABELS, {
    email: 'Email',
    sms: 'SMS',
    whatsapp: 'WhatsApp',
  });

  for (const status of Object.keys(NOTIFICATION_TEMPLATE_STATUS_LABELS)) {
    assert.equal(notificationTemplateStatusLabel(status), NOTIFICATION_TEMPLATE_STATUS_LABELS[status]);
  }
  assert.equal(notificationTemplateStatusLabel('unknown'), 'Draft');
  assert.equal(notificationTemplateChannelLabel('whatsapp'), 'WhatsApp');
  assert.equal(notificationTemplateChannelLabel(''), 'Unknown');

  const codes = [
    'NOTIFICATION_TEMPLATE_NOT_FOUND',
    'NOTIFICATION_TEMPLATE_IMMUTABLE',
    'NOTIFICATION_TEMPLATE_NOT_PUBLISHABLE',
    'NOTIFICATION_TEMPLATE_INVALID',
    'TEMPLATE_VERSION_CONFLICT',
    'NOTIFICATION_TEMPLATE_NOT_PUBLISHED',
    'TEMPLATE_RECIPIENT_INVALID',
    'VALIDATION_ERROR',
    'PERMISSION_DENIED',
    'IDEMPOTENCY_KEY_REUSED',
    'IDEMPOTENCY_IN_PROGRESS',
    'IDEMPOTENCY_KEY_INVALID',
  ];
  const messages = new Set();

  for (const code of codes) {
    const message = notificationTemplateErrorMessage(code);
    assert.equal(typeof message, 'string', code);
    assert.ok(message.length > 0, code);
    assert.notEqual(
      message,
      'We could not complete that notification-template change. Please try again.',
      code
    );
    messages.add(message);
  }
  assert.equal(messages.size, codes.length);

  assert.equal(
    notificationTemplateErrorMessage(
      'NOTIFICATION_TEMPLATE_INVALID',
      'Email templates require a subject before publishing'
    ),
    'Email templates require a subject before publishing'
  );
  assert.equal(
    notificationTemplateErrorMessage('UNKNOWN_CODE', 'The API said no.'),
    'The API said no.'
  );
  assert.match(
    notificationTemplateErrorMessage('UNKNOWN_CODE'),
    /notification-template change/
  );
});

test('template id validation accepts only 24 hex characters', () => {
  assert.equal(isNotificationTemplateId(TEMPLATE_ID), true);
  assert.equal(isNotificationTemplateId('A'.repeat(24)), true);
  assert.equal(isNotificationTemplateId('a'.repeat(23)), false);
  assert.equal(isNotificationTemplateId('a'.repeat(25)), false);
  assert.equal(isNotificationTemplateId('g'.repeat(24)), false);
  assert.equal(isNotificationTemplateId(''), false);
  assert.equal(isNotificationTemplateId(null), false);
  assert.equal(isNotificationTemplateId(undefined), false);
  assert.equal(isNotificationTemplateId(123), false);
});

test('template normalizer handles mongoose ids, missing timestamps and defaults', () => {
  const normalized = normalizeNotificationTemplate({
    _id: TEMPLATE_ID,
    key: 'booking.confirmation',
    channel: 'email',
    locale: 'en',
    version: '3',
    status: 'published',
    subject: 'Hello {{customerName}}',
    text: 'Your booking is confirmed.',
    html: '<p>Hi</p>',
    variables: [' customerName ', 'customerName', 'booking.reference', 4],
    publishedAt: '2026-12-01T10:00:00.000Z',
    createdBy: USER_ID,
    updatedBy: { _id: 'c'.repeat(24) },
  });

  assert.equal(normalized.id, TEMPLATE_ID);
  assert.equal(normalized.key, 'booking.confirmation');
  assert.equal(normalized.version, 3);
  assert.equal(normalized.status, 'published');
  assert.equal(normalized.subject, 'Hello {{customerName}}');
  assert.equal(normalized.html, '<p>Hi</p>');
  assert.deepEqual(normalized.variables, [
    'customerName',
    'booking.reference',
  ]);
  assert.equal(normalized.publishedAt, '2026-12-01T10:00:00.000Z');
  assert.equal(normalized.createdBy, USER_ID);
  assert.equal(normalized.updatedBy, 'c'.repeat(24));
  // toJSON strips timestamps on freshly-mutated entities.
  assert.equal(normalized.createdAt, null);
  assert.equal(normalized.updatedAt, null);

  const sparse = normalizeNotificationTemplate({ _id: 'legacy', version: -2 });

  assert.equal(sparse.id, 'legacy');
  assert.equal(sparse.key, '');
  assert.equal(sparse.channel, '');
  assert.equal(sparse.locale, 'en');
  assert.equal(sparse.version, 0);
  assert.equal(sparse.status, 'draft');
  assert.equal(sparse.subject, null);
  assert.equal(sparse.text, '');
  assert.equal(sparse.html, null);
  assert.deepEqual(sparse.variables, []);
  assert.equal(sparse.publishedAt, null);
  assert.equal(sparse.createdBy, null);
  assert.equal(sparse.updatedBy, null);

  const fromDate = normalizeNotificationTemplate({
    id: TEMPLATE_ID,
    publishedAt: new Date('2026-12-02T00:00:00.000Z'),
    status: 'not-a-status',
    channel: 'push',
  });
  assert.equal(fromDate.publishedAt, '2026-12-02T00:00:00.000Z');
  assert.equal(fromDate.status, 'draft');
  assert.equal(fromDate.channel, '');
});

test('preview and queued-notification normalizers keep their fields', () => {
  const preview = normalizeNotificationTemplatePreview({
    id: TEMPLATE_ID,
    key: 'booking.confirmation',
    channel: 'email',
    locale: 'en',
    version: 2,
    status: 'draft',
    subject: 'Hello Ada',
    text: 'Body',
    html: '<p>Body</p>',
  });

  assert.deepEqual(preview, {
    id: TEMPLATE_ID,
    key: 'booking.confirmation',
    channel: 'email',
    locale: 'en',
    version: 2,
    status: 'draft',
    subject: 'Hello Ada',
    text: 'Body',
    html: '<p>Body</p>',
  });

  const nullPreview = normalizeNotificationTemplatePreview({
    subject: null,
    html: null,
    text: null,
  });
  assert.equal(nullPreview.subject, null);
  assert.equal(nullPreview.html, null);
  assert.equal(nullPreview.text, '');

  const queued = normalizeQueuedNotification({
    _id: USER_ID,
    type: 'system.generic',
    channel: 'email',
    recipient: 'traveller@example.com',
    template: 'booking.confirmation',
    status: 'pending',
    createdAt: '2026-12-21T02:00:00.000Z',
  });
  assert.equal(queued.id, USER_ID);
  assert.equal(queued.status, 'pending');
  assert.equal(queued.recipient, 'traveller@example.com');
  assert.equal(queued.createdAt, '2026-12-21T02:00:00.000Z');

  const sparse = normalizeQueuedNotification({});
  assert.equal(sparse.id, '');
  assert.equal(sparse.status, 'pending');
  assert.equal(sparse.type, '');
});

test('sample payload and date formatter are presentation-safe defaults', () => {
  assert.equal(typeof DEFAULT_TEMPLATE_PAYLOAD.customerName, 'string');
  assert.ok(Object.keys(DEFAULT_TEMPLATE_PAYLOAD).length > 0);
  assert.equal(formatNotificationTemplateDateTime(null), '—');
  assert.equal(formatNotificationTemplateDateTime('not-a-date'), '—');
  assert.notEqual(
    formatNotificationTemplateDateTime('2026-12-01T10:00:00.000Z'),
    '—'
  );
});
