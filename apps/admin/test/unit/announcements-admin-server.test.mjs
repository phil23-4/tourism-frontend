import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  ANNOUNCEMENTS_API,
  cancelAdminAnnouncement,
  createAdminAnnouncement,
  getAdminAnnouncement,
  listAdminAnnouncements,
  previewAdminAnnouncement,
  sendAdminAnnouncement,
  updateAdminAnnouncement,
} from '../../lib/announcements-admin-server.js';

const ANNOUNCEMENT_ID = 'a'.repeat(24);
const USER_ID = 'b'.repeat(24);
const USER_ID_2 = 'c'.repeat(24);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ANNOUNCEMENT = {
  id: ANNOUNCEMENT_ID,
  title: 'Autumn travel update',
  body: 'Bookings are open for the new season.',
  audience: { roles: ['traveller'], userIds: [USER_ID] },
  status: 'draft',
  scheduledAt: null,
  startedAt: null,
  sentAt: null,
  cancelledAt: null,
  failedAt: null,
  recipientCount: 0,
  queuedCount: 0,
  lastError: null,
  createdBy: {
    id: USER_ID,
    username: 'admin',
    email: 'admin@example.com',
    role: 'admin',
  },
  updatedBy: null,
  createdAt: null,
  updatedAt: null,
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

function validInput(overrides = {}) {
  return {
    title: '  Autumn travel update  ',
    body: '  Bookings are open for the new season.  ',
    audience: {
      roles: ['traveller'],
      userIds: [USER_ID],
    },
    ...overrides,
  };
}

function rejection(message, callback) {
  return async () => {
    await assert.rejects(callback, (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(Object.values(error.errors || {}).length > 0);
      return true;
    });
  };
}

test('listAdminAnnouncements validates filters, maps the envelope and normalizes rows', async () => {
  const session = createSession((path) => {
    assert.ok(path.startsWith('/v1/admin/announcements?'));
    return envelope({
      announcements: {
        results: [
          ANNOUNCEMENT,
          {
            _id: USER_ID_2,
            title: 'Legacy draft',
            body: 'Legacy body',
            audience: { roles: ['guide'], userIds: [] },
            status: 'scheduled',
            recipientCount: '4',
            queuedCount: '2',
          },
        ],
        page: '2',
        limit: '10',
        totalPages: '3',
        totalResults: '21',
      },
    });
  });

  const result = await listAdminAnnouncements(session, {
    status: 'scheduled',
    page: '2',
    limit: '10',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(ANNOUNCEMENTS_API, '/v1/admin/announcements');
  assert.equal(url.pathname, '/v1/admin/announcements');
  assert.equal(url.searchParams.get('status'), 'scheduled');
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');
  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);
  assert.equal(result.announcements.length, 2);
  assert.equal(result.announcements[0].id, ANNOUNCEMENT_ID);
  assert.equal(result.announcements[0].status, 'draft');
  assert.deepEqual(result.announcements[0].audience, {
    roles: ['traveller'],
    userIds: [USER_ID],
  });
  assert.equal(result.announcements[1].id, USER_ID_2);
  assert.equal(result.announcements[1].status, 'scheduled');
  assert.equal(result.announcements[1].recipientCount, 4);
  assert.equal(result.announcements[1].queuedCount, 2);
  assert.equal(result.announcements[1].createdAt, null);
  assert.equal(result.announcements[1].createdBy, null);

  for (const input of [
    { status: 'queued' },
    { page: '0' },
    { page: '1.5' },
    { limit: '0' },
    { limit: '101' },
  ]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await rejection(input, () => listAdminAnnouncements(unused, input))();
    assert.equal(unused.calls.length, 0);
  }
});

test('listAdminAnnouncements rejects malformed success envelopes with 502', async () => {
  const badPayloads = [
    null,
    {},
    { announcements: { results: [] } },
    { status: 'error', announcements: { results: [] } },
    { status: 'success' },
    { status: 'success', announcements: [] },
    { status: 'success', announcements: {} },
    { status: 'success', announcements: { results: 'nope' } },
    { status: 'success', announcements: { results: [null] } },
    {
      status: 'success',
      announcements: { results: [{ title: 'Missing id' }] },
    },
  ];

  for (const data of badPayloads) {
    const session = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () => listAdminAnnouncements(session, {}),
      (error) => error instanceof AdminBffError && error.status === 502
    );
  }
});

test('getAdminAnnouncement validates the id, normalizes legacy entities and propagates errors', async () => {
  const session = createSession((path) => {
    assert.equal(path, `/v1/admin/announcements/${ANNOUNCEMENT_ID}`);
    return envelope({
      announcement: {
        ...ANNOUNCEMENT,
        id: undefined,
        _id: ANNOUNCEMENT_ID,
        createdAt: undefined,
        updatedAt: undefined,
      },
    });
  });

  const announcement = await getAdminAnnouncement(session, ANNOUNCEMENT_ID);

  assert.equal(announcement.id, ANNOUNCEMENT_ID);
  assert.equal(announcement.title, 'Autumn travel update');
  assert.equal(announcement.createdAt, null);
  assert.equal(announcement.updatedAt, null);
  assert.equal(announcement.createdBy.username, 'admin');

  for (const badId of ['nope', '', null, undefined, 'a'.repeat(25), 42]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => getAdminAnnouncement(unused, badId),
      (error) =>
        error instanceof AdminBffError &&
        error.status === 400 &&
        error.errorCode === 'VALIDATION_ERROR' &&
        Boolean(error.errors.announcementId)
    );
    assert.equal(unused.calls.length, 0);
  }

  for (const payload of [
    { announcement: null },
    { announcement: { title: 'Missing id' } },
  ]) {
    const missing = createSession(() => envelope(payload));

    await assert.rejects(
      () => getAdminAnnouncement(missing, ANNOUNCEMENT_ID),
      (error) => error instanceof AdminBffError && error.status === 502
    );
  }

  const noStatus = createSession(() => ({
    ok: true,
    data: { announcement: ANNOUNCEMENT },
  }));

  await assert.rejects(
    () => getAdminAnnouncement(noStatus, ANNOUNCEMENT_ID),
    (error) => error instanceof AdminBffError && error.status === 502
  );

  const apiError = Object.assign(new Error('Announcement not found'), {
    status: 404,
    errorCode: 'ANNOUNCEMENT_NOT_FOUND',
  });
  const failing = createSession(() => {
    throw apiError;
  });

  await assert.rejects(
    () => getAdminAnnouncement(failing, ANNOUNCEMENT_ID),
    (error) => error === apiError
  );
});

test('createAdminAnnouncement validates locally, posts the payload and attaches a fresh idempotency key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, '/v1/admin/announcements');
    assert.equal(options.method, 'POST');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({
      announcement: {
        _id: ANNOUNCEMENT_ID,
        title: 'Autumn travel update',
        body: 'Bookings are open for the new season.',
        audience: { roles: ['traveller'], userIds: [USER_ID] },
        status: 'draft',
      },
    });
  });

  const created = await createAdminAnnouncement(session, validInput());
  const body = session.calls[0].options.body;

  assert.equal(created.id, ANNOUNCEMENT_ID);
  assert.equal(created.status, 'draft');
  assert.deepEqual(body, {
    title: 'Autumn travel update',
    body: 'Bookings are open for the new season.',
    audience: { roles: ['traveller'], userIds: [USER_ID] },
  });
  assert.deepEqual(Object.keys(body).sort(), ['audience', 'body', 'title']);

  const second = createSession(() => envelope({ announcement: ANNOUNCEMENT }));
  await createAdminAnnouncement(second, validInput());
  assert.notEqual(
    session.calls[0].options.headers['Idempotency-Key'],
    second.calls[0].options.headers['Idempotency-Key']
  );

  for (const input of [
    {},
    validInput({ title: '' }),
    validInput({ body: 'x'.repeat(50001) }),
    validInput({ audience: { roles: ['Bad Role'], userIds: [] } }),
    validInput({ audience: { roles: [], userIds: ['not-an-id'] } }),
  ]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await rejection(input, () => createAdminAnnouncement(unused, input))();
    assert.equal(unused.calls.length, 0);
  }

  const apiError = Object.assign(new Error('Unknown audience roles: nobody'), {
    status: 400,
    errorCode: 'UNKNOWN_ROLE',
  });
  const failing = createSession(() => {
    throw apiError;
  });

  await assert.rejects(
    () => createAdminAnnouncement(failing, validInput()),
    (error) => error === apiError
  );
});

test('updateAdminAnnouncement validates id and partial body, patches and propagates immutability', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/announcements/${ANNOUNCEMENT_ID}`);
    assert.equal(options.method, 'PATCH');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({
      announcement: { ...ANNOUNCEMENT, title: 'A new title' },
    });
  });

  const updated = await updateAdminAnnouncement(session, ANNOUNCEMENT_ID, {
    title: '  A new title  ',
  });

  assert.equal(updated.title, 'A new title');
  assert.deepEqual(session.calls[0].options.body, { title: 'A new title' });

  const audienceSession = createSession((path, options) => {
    assert.equal(options.method, 'PATCH');
    return envelope({
      announcement: {
        ...ANNOUNCEMENT,
        audience: { roles: ['guide'], userIds: [] },
      },
    });
  });

  await updateAdminAnnouncement(audienceSession, ANNOUNCEMENT_ID, {
    audience: { roles: ['guide'], userIds: [] },
  });
  assert.deepEqual(audienceSession.calls[0].options.body, {
    audience: { roles: ['guide'], userIds: [] },
  });

  const unused = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => updateAdminAnnouncement(unused, 'nope', { title: 'x' }),
    (error) =>
      error instanceof AdminBffError &&
      error.status === 400 &&
      error.errorCode === 'VALIDATION_ERROR'
  );
  await rejection({}, () =>
    updateAdminAnnouncement(unused, ANNOUNCEMENT_ID, {})
  )();
  await rejection({}, () =>
    updateAdminAnnouncement(unused, ANNOUNCEMENT_ID, { body: '' })
  )();
  assert.equal(unused.calls.length, 0);

  const immutable = Object.assign(new Error('Only draft announcements can be edited'), {
    status: 409,
    errorCode: 'ANNOUNCEMENT_IMMUTABLE',
  });
  const failing = createSession(() => {
    throw immutable;
  });

  await assert.rejects(
    () => updateAdminAnnouncement(failing, ANNOUNCEMENT_ID, { title: 'x' }),
    (error) => error === immutable
  );
});

test('previewAdminAnnouncement validates the id, normalizes the preview and rejects bad envelopes', async () => {
  const rawPreview = {
    announcement: ANNOUNCEMENT,
    estimatedRecipients: 12,
    sampleRecipients: [
      {
        id: USER_ID,
        username: 'jane',
        email: 'jane@example.com',
        role: 'traveller',
      },
    ],
    rendered: {
      subject: 'Autumn travel update',
      text: 'Bookings are open for the new season.',
      html: '<p>Bookings are open for the new season.</p>',
      source: 'database',
      version: 4,
    },
  };
  const session = createSession((path) => {
    assert.equal(
      path,
      `/v1/admin/announcements/${ANNOUNCEMENT_ID}/preview`
    );
    return envelope({ preview: rawPreview });
  });

  const preview = await previewAdminAnnouncement(
    session,
    ANNOUNCEMENT_ID
  );

  assert.equal(preview.announcement.id, ANNOUNCEMENT_ID);
  assert.equal(preview.estimatedRecipients, 12);
  assert.equal(preview.sampleRecipients.length, 1);
  assert.equal(preview.sampleRecipients[0].username, 'jane');
  assert.deepEqual(preview.rendered, rawPreview.rendered);

  for (const badId of ['nope', '', null, undefined, 7]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => previewAdminAnnouncement(unused, badId),
      (error) =>
        error instanceof AdminBffError &&
        error.status === 400 &&
        error.errorCode === 'VALIDATION_ERROR'
    );
    assert.equal(unused.calls.length, 0);
  }

  const malformed = [
    null,
    {},
    { preview: null },
    { preview: {} },
    {
      preview: {
        ...rawPreview,
        announcement: { title: 'Missing id' },
      },
    },
    { preview: { ...rawPreview, estimatedRecipients: '4' } },
    { preview: { ...rawPreview, estimatedRecipients: -1 } },
    { preview: { ...rawPreview, sampleRecipients: null } },
    { preview: { ...rawPreview, sampleRecipients: ['jane'] } },
    { preview: { ...rawPreview, rendered: null } },
    {
      preview: {
        ...rawPreview,
        rendered: { ...rawPreview.rendered, text: null },
      },
    },
    {
      preview: {
        ...rawPreview,
        rendered: { ...rawPreview.rendered, subject: 42 },
      },
    },
  ];

  for (const data of malformed) {
    const bad = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () => previewAdminAnnouncement(bad, ANNOUNCEMENT_ID),
      (error) => error instanceof AdminBffError && error.status === 502
    );
  }

  const apiError = Object.assign(new Error('Announcement not found'), {
    status: 404,
    errorCode: 'ANNOUNCEMENT_NOT_FOUND',
  });
  const failing = createSession(() => {
    throw apiError;
  });

  await assert.rejects(
    () => previewAdminAnnouncement(failing, ANNOUNCEMENT_ID),
    (error) => error === apiError
  );
});

test('sendAdminAnnouncement requires confirmation locally before any upstream call', async () => {
  for (const input of [{}, { confirm: false }, { confirm: 'true' }]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => sendAdminAnnouncement(unused, ANNOUNCEMENT_ID, input),
      (error) =>
        error instanceof AdminBffError &&
        error.status === 400 &&
        error.errorCode === 'ANNOUNCEMENT_CONFIRM_REQUIRED' &&
        Boolean(error.errors.confirm)
    );
    assert.equal(unused.calls.length, 0);
  }

  const invalidDate = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () =>
      sendAdminAnnouncement(invalidDate, ANNOUNCEMENT_ID, {
        confirm: true,
        scheduledAt: 'tomorrow',
      }),
    (error) =>
      error instanceof AdminBffError &&
      error.status === 400 &&
      error.errorCode === 'VALIDATION_ERROR' &&
      Boolean(error.errors.scheduledAt)
  );
  assert.equal(invalidDate.calls.length, 0);
});

test('sendAdminAnnouncement posts confirm + ISO schedule with an idempotency key', async () => {
  const scheduledAt = '2030-01-02T03:04:05.000Z';
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/announcements/${ANNOUNCEMENT_ID}/send`);
    assert.equal(options.method, 'POST');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({
      announcement: {
        ...ANNOUNCEMENT,
        status: 'scheduled',
        scheduledAt,
      },
    });
  });

  const scheduled = await sendAdminAnnouncement(session, ANNOUNCEMENT_ID, {
    confirm: true,
    scheduledAt: '2030-01-02T05:04:05+02:00',
  });

  assert.equal(scheduled.status, 'scheduled');
  assert.equal(scheduled.scheduledAt, scheduledAt);
  assert.deepEqual(session.calls[0].options.body, {
    confirm: true,
    scheduledAt,
  });

  const immediate = createSession((path, options) => {
    assert.equal(path, `/v1/admin/announcements/${ANNOUNCEMENT_ID}/send`);
    assert.equal(options.method, 'POST');
    return envelope({ announcement: { ...ANNOUNCEMENT, status: 'scheduled' } });
  });

  const sentNow = await sendAdminAnnouncement(
    immediate,
    ANNOUNCEMENT_ID,
    { confirm: true }
  );

  assert.equal(sentNow.status, 'scheduled');
  assert.deepEqual(immediate.calls[0].options.body, {
    confirm: true,
    scheduledAt: null,
  });

  for (const badId of ['nope', '', null]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => sendAdminAnnouncement(unused, badId, { confirm: true }),
      (error) =>
        error instanceof AdminBffError &&
        error.status === 400 &&
        error.errorCode === 'VALIDATION_ERROR'
    );
    assert.equal(unused.calls.length, 0);
  }

  const apiError = Object.assign(
    new Error('Only draft, scheduled, or failed announcements can be sent'),
    { status: 409, errorCode: 'ANNOUNCEMENT_NOT_SENDABLE' }
  );
  const failing = createSession(() => {
    throw apiError;
  });

  await assert.rejects(
    () =>
      sendAdminAnnouncement(failing, ANNOUNCEMENT_ID, { confirm: true }),
    (error) => error === apiError
  );

  const confirmRequired = Object.assign(
    new Error('Set confirm=true after reviewing the audience preview'),
    { status: 400, errorCode: 'ANNOUNCEMENT_CONFIRM_REQUIRED' }
  );
  const confirmFailing = createSession(() => {
    throw confirmRequired;
  });

  await assert.rejects(
    () =>
      sendAdminAnnouncement(confirmFailing, ANNOUNCEMENT_ID, {
        confirm: true,
      }),
    (error) => error === confirmRequired
  );
});

test('cancelAdminAnnouncement validates the id, posts with an idempotency key and propagates conflicts', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/announcements/${ANNOUNCEMENT_ID}/cancel`);
    assert.equal(options.method, 'POST');
    assert.equal(options.body, undefined);
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({
      announcement: {
        ...ANNOUNCEMENT,
        status: 'cancelled',
        cancelledAt: '2030-01-03T10:00:00.000Z',
      },
    });
  });

  const cancelled = await cancelAdminAnnouncement(session, ANNOUNCEMENT_ID);

  assert.equal(cancelled.status, 'cancelled');
  assert.equal(cancelled.cancelledAt, '2030-01-03T10:00:00.000Z');

  for (const badId of ['nope', '', null, undefined, 42]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => cancelAdminAnnouncement(unused, badId),
      (error) =>
        error instanceof AdminBffError &&
        error.status === 400 &&
        error.errorCode === 'VALIDATION_ERROR'
    );
    assert.equal(unused.calls.length, 0);
  }

  const badEnvelope = createSession(() => envelope({ announcement: null }));

  await assert.rejects(
    () => cancelAdminAnnouncement(badEnvelope, ANNOUNCEMENT_ID),
    (error) => error instanceof AdminBffError && error.status === 502
  );

  const apiError = Object.assign(
    new Error('Announcement has already finished'),
    { status: 409, errorCode: 'ANNOUNCEMENT_NOT_CANCELLABLE' }
  );
  const failing = createSession(() => {
    throw apiError;
  });

  await assert.rejects(
    () => cancelAdminAnnouncement(failing, ANNOUNCEMENT_ID),
    (error) => error === apiError
  );
});
