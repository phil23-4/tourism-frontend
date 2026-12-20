import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ANNOUNCEMENT_PAGE_SIZE,
  ANNOUNCEMENT_STATUSES,
  ANNOUNCEMENT_STATUS_LABELS,
  ANNOUNCEMENT_STATUS_TONES,
  announcementActorDetail,
  announcementCreatorName,
  announcementErrorMessage,
  announcementStatusDescription,
  announcementStatusLabel,
  announcementStatusTone,
  buildAnnouncementListQuery,
  formatAnnouncementAudience,
  formatAnnouncementDateTime,
  fromDateTimeLocal,
  isAnnouncementCancellable,
  isAnnouncementEditable,
  isAnnouncementId,
  isAnnouncementSendable,
  isFutureAnnouncementTime,
  marketingOptInNotice,
  normalizeAnnouncement,
  normalizeAnnouncementPreview,
  parseAudienceRoles,
  parseAudienceUserIds,
  toAnnouncementFormValues,
  toDateTimeLocal,
  validateAnnouncementInput,
  validateAnnouncementListQuery,
  validateAnnouncementUpdate,
  validateSendAnnouncementInput,
} from '../../lib/announcements-admin.js';

const USER_ID = 'a'.repeat(24);
const USER_ID_2 = 'B'.repeat(24);
const USER_ID_3 = 'c'.repeat(24);

function validInput(overrides = {}) {
  return {
    title: '  Autumn travel update  ',
    body: '  Bookings are open for the new season.  ',
    audience: {
      roles: ['traveller', 'guide', 'traveller'],
      userIds: [USER_ID, USER_ID, USER_ID_2],
    },
    ...overrides,
  };
}

test('announcement status helpers expose labels, tones and transition rules', () => {
  assert.equal(ANNOUNCEMENT_PAGE_SIZE, 25);
  assert.deepEqual(
    [...ANNOUNCEMENT_STATUSES],
    ['draft', 'scheduled', 'sending', 'sent', 'cancelled', 'failed']
  );

  for (const status of ANNOUNCEMENT_STATUSES) {
    assert.equal(announcementStatusLabel(status), ANNOUNCEMENT_STATUS_LABELS[status]);
    assert.equal(announcementStatusTone(status), ANNOUNCEMENT_STATUS_TONES[status]);
    assert.ok(announcementStatusDescription(status).length > 0);
  }

  assert.equal(announcementStatusLabel('unknown'), 'Unknown');
  assert.equal(announcementStatusTone('unknown'), 'neutral');
  assert.equal(announcementStatusDescription('unknown'), '');

  assert.equal(isAnnouncementEditable({ status: 'draft' }), true);
  for (const status of ['scheduled', 'sending', 'sent', 'cancelled', 'failed']) {
    assert.equal(isAnnouncementEditable({ status }), false);
  }

  assert.equal(isAnnouncementSendable({ status: 'draft' }), true);
  assert.equal(isAnnouncementSendable({ status: 'scheduled' }), true);
  assert.equal(isAnnouncementSendable({ status: 'failed' }), true);
  assert.equal(isAnnouncementSendable({ status: 'sending' }), false);
  assert.equal(isAnnouncementSendable({ status: 'sent' }), false);
  assert.equal(isAnnouncementSendable({ status: 'cancelled' }), false);

  for (const status of ['draft', 'scheduled', 'sending', 'failed']) {
    assert.equal(isAnnouncementCancellable({ status }), true);
  }
  assert.equal(isAnnouncementCancellable({ status: 'sent' }), false);
  assert.equal(isAnnouncementCancellable({ status: 'cancelled' }), false);
  assert.equal(isAnnouncementCancellable(null), false);
});

test('announcement error messages cover every documented API code', () => {
  const codes = [
    'ANNOUNCEMENT_NOT_FOUND',
    'ANNOUNCEMENT_IMMUTABLE',
    'ANNOUNCEMENT_CONFIRM_REQUIRED',
    'ANNOUNCEMENT_NOT_SENDABLE',
    'ANNOUNCEMENT_NOT_CANCELLABLE',
    'UNKNOWN_ROLE',
    'VALIDATION_ERROR',
    'PERMISSION_DENIED',
  ];

  for (const code of codes) {
    const message = announcementErrorMessage(code);

    assert.ok(message.length > 0);
    assert.notEqual(
      message,
      'We could not complete that announcement change. Please try again.'
    );
  }

  assert.match(announcementErrorMessage('UNKNOWN_ROLE'), /roles/i);
  assert.equal(
    announcementErrorMessage('SOMETHING_ELSE', 'Useful fallback'),
    'Useful fallback'
  );
  assert.equal(
    announcementErrorMessage('SOMETHING_ELSE'),
    'We could not complete that announcement change. Please try again.'
  );
});

test('announcement ids must be 24 hex characters', () => {
  assert.equal(isAnnouncementId(USER_ID), true);
  assert.equal(isAnnouncementId('  ' + USER_ID + '  '), true);
  assert.equal(isAnnouncementId(USER_ID_2), true);

  for (const value of [
    '',
    'nope',
    'g'.repeat(24),
    'a'.repeat(23),
    'a'.repeat(25),
    null,
    undefined,
    42,
  ]) {
    assert.equal(isAnnouncementId(value), false);
  }
});

test('audience tokens accept comma or whitespace text and API arrays', () => {
  assert.deepEqual(parseAudienceRoles('traveller, guide\noperator'), [
    'traveller',
    'guide',
    'operator',
  ]);
  assert.deepEqual(parseAudienceRoles(['traveller', 'guide']), [
    'traveller',
    'guide',
  ]);
  assert.deepEqual(parseAudienceRoles('traveller traveller'), ['traveller']);
  assert.deepEqual(parseAudienceRoles(''), []);
  assert.deepEqual(parseAudienceRoles(undefined), []);

  assert.deepEqual(
    parseAudienceUserIds(`${USER_ID}, ${USER_ID_2}\n${USER_ID}`),
    [USER_ID, USER_ID_2]
  );
  assert.deepEqual(parseAudienceUserIds([USER_ID, USER_ID_2]), [
    USER_ID,
    USER_ID_2,
  ]);
  assert.deepEqual(parseAudienceUserIds(null), []);
});

test('create/edit validation trims fields and normalises the audience', () => {
  const result = validateAnnouncementInput(validInput());

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.value, {
    title: 'Autumn travel update',
    body: 'Bookings are open for the new season.',
    audience: {
      roles: ['traveller', 'guide'],
      userIds: [USER_ID, USER_ID_2],
    },
  });

  const formShape = validateAnnouncementInput({
    title: 'Form title',
    body: 'Form body',
    roles: 'traveller, guide',
    userIds: `${USER_ID}\n${USER_ID_2}`,
  });

  assert.equal(formShape.valid, true);
  assert.deepEqual(formShape.value.audience, {
    roles: ['traveller', 'guide'],
    userIds: [USER_ID, USER_ID_2],
  });

  const emptyAudience = validateAnnouncementInput({
    title: 'Title',
    body: 'Body',
  });

  assert.equal(emptyAudience.valid, true);
  assert.deepEqual(emptyAudience.value.audience, {
    roles: [],
    userIds: [],
  });
});

test('create/edit validation reports title, body and audience field errors', () => {
  const missing = validateAnnouncementInput({});

  assert.equal(missing.valid, false);
  assert.ok(missing.errors.title);
  assert.ok(missing.errors.body);
  assert.deepEqual(missing.value, {});

  assert.ok(
    validateAnnouncementInput(validInput({ title: 'x'.repeat(201) })).errors
      .title
  );
  assert.equal(
    validateAnnouncementInput(validInput({ title: 'x'.repeat(200) })).valid,
    true
  );
  assert.ok(
    validateAnnouncementInput(validInput({ body: 'x'.repeat(50001) })).errors
      .body
  );
  assert.equal(
    validateAnnouncementInput(validInput({ body: 'x'.repeat(50000) })).valid,
    true
  );

  for (const role of ['Traveller', 'a', 'traveller!', '1role', 'x'.repeat(65)]) {
    const result = validateAnnouncementInput(
      validInput({ audience: { roles: [role], userIds: [] } })
    );

    assert.equal(result.valid, false, role);
    assert.ok(result.errors.roles, role);
  }

  const longestRole = 'a' + 'b'.repeat(63);
  assert.equal(
    validateAnnouncementInput(
      validInput({ audience: { roles: [longestRole], userIds: [] } })
    ).valid,
    true
  );

  for (const id of ['abc', 'z'.repeat(24), 'a'.repeat(25), 42]) {
    const result = validateAnnouncementInput(
      validInput({ audience: { roles: [], userIds: [id] } })
    );

    assert.equal(result.valid, false, String(id));
    assert.ok(result.errors.userIds, String(id));
  }

  const badAudience = validateAnnouncementInput(
    validInput({ audience: 'traveller' })
  );

  assert.equal(badAudience.valid, false);
  assert.ok(badAudience.errors.audience);

  const badRoles = validateAnnouncementInput(
    validInput({ audience: { roles: [42], userIds: [] } })
  );

  assert.ok(badRoles.errors.roles);
  const badIds = validateAnnouncementInput(
    validInput({ audience: { roles: [], userIds: { id: USER_ID } } })
  );

  assert.ok(badIds.errors.userIds);
});

test('update validation accepts a partial body and requires at least one field', () => {
  const empty = validateAnnouncementUpdate({});

  assert.equal(empty.valid, false);
  assert.ok(empty.errors.form);

  const titleOnly = validateAnnouncementUpdate({ title: '  New title  ' });

  assert.equal(titleOnly.valid, true);
  assert.deepEqual(titleOnly.value, { title: 'New title' });

  const audienceOnly = validateAnnouncementUpdate({
    audience: { roles: ['guide'], userIds: [USER_ID] },
  });

  assert.equal(audienceOnly.valid, true);
  assert.deepEqual(audienceOnly.value, {
    audience: { roles: ['guide'], userIds: [USER_ID] },
  });

  const formAudience = validateAnnouncementUpdate({
    roles: 'guide',
    userIds: USER_ID,
  });

  assert.equal(formAudience.valid, true);
  assert.deepEqual(formAudience.value.audience, {
    roles: ['guide'],
    userIds: [USER_ID],
  });

  assert.ok(validateAnnouncementUpdate({ title: '' }).errors.title);
  assert.ok(
    validateAnnouncementUpdate({
      audience: { roles: ['Bad Role'], userIds: [] },
    }).errors.roles
  );
  assert.deepEqual(validateAnnouncementUpdate(null).value, {});
});

test('list-query validation mirrors the API status, page and limit rules', () => {
  const defaults = validateAnnouncementListQuery({});

  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    page: 1,
    limit: ANNOUNCEMENT_PAGE_SIZE,
  });

  const filtered = validateAnnouncementListQuery({
    status: 'scheduled',
    page: '3',
    limit: '100',
  });

  assert.equal(filtered.valid, true);
  assert.deepEqual(filtered.value, {
    status: 'scheduled',
    page: 3,
    limit: 100,
  });

  assert.equal(
    validateAnnouncementListQuery({ status: ['sent'] }).value.status,
    'sent'
  );
  assert.ok(validateAnnouncementListQuery({ status: 'queued' }).errors.status);
  assert.ok(validateAnnouncementListQuery({ page: '0' }).errors.page);
  assert.ok(validateAnnouncementListQuery({ page: '1.5' }).errors.page);
  assert.ok(validateAnnouncementListQuery({ limit: '0' }).errors.limit);
  assert.ok(validateAnnouncementListQuery({ limit: '101' }).errors.limit);

  const query = buildAnnouncementListQuery({
    status: 'failed',
    page: 2,
    limit: 10,
  });
  const params = new URLSearchParams(query);

  assert.equal(params.get('status'), 'failed');
  assert.equal(params.get('page'), '2');
  assert.equal(params.get('limit'), '10');
  assert.equal(
    buildAnnouncementListQuery({ page: 1, limit: 25 }),
    'page=1&limit=25'
  );
});

test('send validation requires an explicit confirm and a real ISO timestamp', () => {
  const immediate = validateSendAnnouncementInput({ confirm: true });

  assert.equal(immediate.valid, true);
  assert.deepEqual(immediate.value, { confirm: true, scheduledAt: null });

  const iso = '2030-01-02T03:04:05.000Z';
  const scheduled = validateSendAnnouncementInput({
    confirm: true,
    scheduledAt: iso,
  });

  assert.equal(scheduled.valid, true);
  assert.deepEqual(scheduled.value, { confirm: true, scheduledAt: iso });

  const withOffset = validateSendAnnouncementInput({
    confirm: true,
    scheduledAt: '2030-01-02T05:04:05+02:00',
  });

  assert.equal(withOffset.valid, true);
  assert.equal(withOffset.value.scheduledAt, iso);

  assert.equal(
    validateSendAnnouncementInput({ confirm: true, scheduledAt: null }).valid,
    true
  );
  assert.equal(
    validateSendAnnouncementInput({ confirm: true, scheduledAt: '' }).valid,
    true
  );

  for (const confirm of [
    undefined,
    false,
    'true',
    1,
    null,
  ]) {
    const result = validateSendAnnouncementInput({ confirm });

    assert.equal(result.valid, false, String(confirm));
    assert.ok(result.errors.confirm, String(confirm));
  }

  for (const scheduledAt of [
    '2030-01-02T03:04',
    'tomorrow',
    '2030-13-01T00:00:00Z',
    123,
    {},
  ]) {
    const result = validateSendAnnouncementInput({
      confirm: true,
      scheduledAt,
    });

    assert.equal(result.valid, false, String(scheduledAt));
    assert.ok(result.errors.scheduledAt, String(scheduledAt));
  }

  const both = validateSendAnnouncementInput({
    confirm: false,
    scheduledAt: 'not-a-date',
  });

  assert.equal(both.valid, false);
  assert.ok(both.errors.confirm);
  assert.ok(both.errors.scheduledAt);
});

test('normalizeAnnouncement maps ids, audience, counts, actors and missing timestamps', () => {
  const raw = {
    _id: USER_ID,
    title: 'Hello',
    body: 'Message body',
    audience: {
      roles: ['traveller', ' traveller '],
      userIds: [USER_ID_2, { _id: USER_ID_3 }, USER_ID_2],
    },
    status: 'sent',
    scheduledAt: new Date('2030-01-01T10:00:00.000Z'),
    startedAt: null,
    sentAt: '2030-01-01T10:05:00.000Z',
    cancelledAt: undefined,
    failedAt: null,
    recipientCount: '12',
    queuedCount: 7.9,
    lastError: '',
    createdBy: {
      _id: USER_ID_3,
      username: 'admin',
      email: 'admin@example.com',
      role: 'admin',
    },
    updatedBy: USER_ID_2,
  };
  const announcement = normalizeAnnouncement(raw);

  assert.equal(announcement.id, USER_ID);
  assert.equal(announcement.status, 'sent');
  assert.deepEqual(announcement.audience, {
    roles: ['traveller'],
    userIds: [USER_ID_2, USER_ID_3],
  });
  assert.equal(announcement.scheduledAt, '2030-01-01T10:00:00.000Z');
  assert.equal(announcement.startedAt, null);
  assert.equal(announcement.sentAt, '2030-01-01T10:05:00.000Z');
  assert.equal(announcement.cancelledAt, null);
  assert.equal(announcement.failedAt, null);
  assert.equal(announcement.recipientCount, 12);
  assert.equal(announcement.queuedCount, 7);
  assert.equal(announcement.lastError, null);
  assert.equal(announcement.createdAt, null);
  assert.equal(announcement.updatedAt, null);
  assert.deepEqual(announcement.createdBy, {
    id: USER_ID_3,
    username: 'admin',
    email: 'admin@example.com',
    role: 'admin',
  });
  assert.deepEqual(announcement.updatedBy, {
    id: USER_ID_2,
    username: '',
    email: '',
    role: '',
  });

  const fallback = normalizeAnnouncement({
    _id: USER_ID,
    status: 'mystery',
    title: 42,
    recipientCount: 'not-a-number',
    lastError: 'Worker stopped',
  });

  assert.equal(fallback.status, 'draft');
  assert.equal(fallback.title, '');
  assert.equal(fallback.recipientCount, 0);
  assert.equal(fallback.queuedCount, 0);
  assert.equal(fallback.lastError, 'Worker stopped');
  assert.equal(fallback.createdBy, null);
  assert.equal(fallback.updatedBy, null);
  assert.deepEqual(normalizeAnnouncement(null).audience, {
    roles: [],
    userIds: [],
  });
  assert.equal(normalizeAnnouncement(null).id, '');
});

test('preview normalization and display helpers include the opt-in estimate', () => {
  const preview = normalizeAnnouncementPreview({
    announcement: {
      _id: USER_ID,
      title: 'Hello',
      body: 'Body',
      audience: { roles: [], userIds: [] },
      status: 'draft',
    },
    estimatedRecipients: '9',
    sampleRecipients: [
      {
        id: USER_ID_2,
        username: 'jane',
        email: 'jane@example.com',
        role: 'traveller',
      },
      { _id: USER_ID_3, username: 'sam', email: 'sam@example.com' },
      null,
    ],
    rendered: {
      subject: 'Hello',
      text: 'Body',
      html: '<p>Body</p>',
      source: 'database',
      version: '3',
    },
  });

  assert.equal(preview.announcement.id, USER_ID);
  assert.equal(preview.estimatedRecipients, 9);
  assert.equal(preview.sampleRecipients.length, 2);
  assert.equal(preview.sampleRecipients[0].username, 'jane');
  assert.equal(preview.sampleRecipients[1].id, USER_ID_3);
  assert.equal(preview.sampleRecipients[1].role, '');
  assert.deepEqual(preview.rendered, {
    subject: 'Hello',
    text: 'Body',
    html: '<p>Body</p>',
    source: 'database',
    version: 3,
  });

  const empty = normalizeAnnouncementPreview({});

  assert.equal(empty.estimatedRecipients, 0);
  assert.deepEqual(empty.sampleRecipients, []);
  assert.deepEqual(empty.rendered, {
    subject: null,
    text: '',
    html: null,
    source: '',
    version: null,
  });
  assert.equal(empty.announcement.id, '');

  assert.match(marketingOptInNotice(9), /opted in to marketing/i);
  assert.match(marketingOptInNotice(9), /\b9\b/);
  assert.match(marketingOptInNotice('lots'), /\b0\b/);

  assert.equal(
    formatAnnouncementAudience({ roles: ['traveller'], userIds: [USER_ID] }),
    'Roles: traveller · 1 specific user'
  );
  assert.equal(
    formatAnnouncementAudience({ roles: [], userIds: [USER_ID, USER_ID_2] }),
    '2 specific users'
  );
  assert.equal(
    formatAnnouncementAudience({ roles: [], userIds: [] }),
    'All marketing subscribers'
  );
  assert.equal(formatAnnouncementAudience(null), 'All marketing subscribers');

  assert.equal(announcementCreatorName({ username: 'admin' }), 'admin');
  assert.equal(
    announcementCreatorName({ username: '', email: 'admin@example.com' }),
    'admin@example.com'
  );
  assert.equal(announcementCreatorName(null), 'Unknown administrator');
  assert.equal(
    announcementActorDetail({ email: 'admin@example.com', role: 'admin' }),
    'admin@example.com · admin'
  );
  assert.equal(announcementActorDetail(null), '');

  assert.equal(formatAnnouncementDateTime(null), '');
  assert.equal(formatAnnouncementDateTime('not-a-date'), '');
  assert.notEqual(formatAnnouncementDateTime('2030-01-01T10:00:00.000Z'), '');
});

test('form values and datetime-local helpers round-trip the scheduled send time', () => {
  const form = toAnnouncementFormValues({
    _id: USER_ID,
    title: 'Hello',
    body: 'Body',
    audience: {
      roles: ['traveller', 'guide'],
      userIds: [USER_ID_2, USER_ID_3],
    },
  });

  assert.deepEqual(form, {
    title: 'Hello',
    body: 'Body',
    roles: 'traveller, guide',
    userIds: `${USER_ID_2}\n${USER_ID_3}`,
  });

  const local = '2030-01-02T03:04';
  const iso = fromDateTimeLocal(local);
  const expected = new Date(2030, 0, 2, 3, 4, 0, 0);

  assert.equal(new Date(iso).getTime(), expected.getTime());
  assert.equal(toDateTimeLocal(iso), local);
  assert.equal(fromDateTimeLocal(''), '');
  assert.equal(fromDateTimeLocal('not-a-date'), null);
  assert.equal(toDateTimeLocal(null), '');
  assert.equal(toDateTimeLocal('not-a-date'), '');

  assert.equal(
    isFutureAnnouncementTime('2030-01-01T00:00:00.000Z', Date.parse('2029-01-01T00:00:00.000Z')),
    true
  );
  assert.equal(
    isFutureAnnouncementTime('2020-01-01T00:00:00.000Z', Date.parse('2029-01-01T00:00:00.000Z')),
    false
  );
  assert.equal(isFutureAnnouncementTime(null), false);
  assert.equal(isFutureAnnouncementTime('not-a-date'), false);
});
