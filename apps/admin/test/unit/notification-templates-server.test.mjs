import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  archiveAdminNotificationTemplate,
  createAdminNotificationTemplate,
  getAdminNotificationTemplate,
  listAdminNotificationTemplates,
  previewAdminNotificationTemplate,
  publishAdminNotificationTemplate,
  resendAdminNotificationTemplate,
  updateAdminNotificationTemplate,
} from '../../lib/notification-templates-server.js';

const TEMPLATE_ID = 'a'.repeat(24);
const USER_ID = 'b'.repeat(24);
const NOTIFICATION_ID = 'c'.repeat(24);

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const TEMPLATE = {
  _id: TEMPLATE_ID,
  key: 'booking.confirmation',
  channel: 'email',
  locale: 'en',
  version: 2,
  status: 'published',
  subject: 'Hello {{customerName}}',
  text: 'Your booking {{bookingReference}} is confirmed.',
  html: '<p>Hi {{customerName}}</p>',
  variables: ['customerName', 'bookingReference'],
  publishedAt: '2026-12-01T10:00:00.000Z',
  createdBy: USER_ID,
  updatedBy: USER_ID,
};

const PREVIEW = {
  id: TEMPLATE_ID,
  key: 'booking.confirmation',
  channel: 'email',
  locale: 'en',
  version: 2,
  status: 'published',
  subject: 'Hello Ada',
  text: 'Your booking VZ-1 is confirmed.',
  html: '<p>Hi Ada</p>',
};

const NOTIFICATION = {
  _id: NOTIFICATION_ID,
  type: 'system.generic',
  channel: 'email',
  recipient: 'traveller@example.com',
  template: 'booking.confirmation',
  status: 'pending',
  createdAt: '2026-12-21T02:00:00.000Z',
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

async function rejectsValidation(promise, field) {
  await assert.rejects(promise, (error) => {
    assert.ok(error instanceof AdminBffError);
    assert.equal(error.status, 400);
    assert.equal(error.errorCode, 'VALIDATION_ERROR');
    assert.ok(error.errors && error.errors[field], `expected errors.${field}`);
    return true;
  });
}

async function rejectsBadGateway(promise) {
  await assert.rejects(promise, (error) => {
    assert.ok(error instanceof AdminBffError);
    assert.equal(error.status, 502);
    return true;
  });
}

function validCreateInput(overrides = {}) {
  return {
    key: 'booking.confirmation',
    channel: 'email',
    locale: 'en',
    subject: '  Hello {{customerName}}  ',
    text: 'Your booking {{bookingReference}} is confirmed.',
    html: '<p>Hi {{customerName}}</p>',
    variables: 'customerName, booking.reference',
    ...overrides,
  };
}

test('listAdminNotificationTemplates validates before upstream and maps the page envelope', async () => {
  const session = createSession((path) => {
    assert.ok(path.startsWith('/v1/admin/notification-templates?'));
    return envelope({
      templates: {
        results: [
          TEMPLATE,
          {
            _id: USER_ID,
            key: 'legacy.sms',
            channel: 'sms',
            version: '1',
            status: 'draft',
            text: 'Hi',
          },
        ],
        page: '2',
        limit: '10',
        totalPages: '3',
        totalResults: '21',
      },
    });
  });

  const result = await listAdminNotificationTemplates(session, {
    key: 'booking.confirmation',
    channel: 'email',
    locale: 'en',
    status: 'published',
    page: '2',
    limit: '10',
  });

  assert.equal(session.calls.length, 1);

  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/admin/notification-templates');
  assert.equal(url.searchParams.get('key'), 'booking.confirmation');
  assert.equal(url.searchParams.get('channel'), 'email');
  assert.equal(url.searchParams.get('locale'), 'en');
  assert.equal(url.searchParams.get('status'), 'published');
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');
  assert.equal(session.calls[0].options?.method, undefined);

  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);
  assert.equal(result.templates.length, 2);
  assert.equal(result.templates[0].id, TEMPLATE_ID);
  assert.equal(result.templates[0].key, 'booking.confirmation');
  assert.equal(result.templates[0].version, 2);
  assert.equal(result.templates[0].createdAt, null);
  assert.equal(result.templates[1].id, USER_ID);
  assert.equal(result.templates[1].channel, 'sms');
  assert.equal(result.templates[1].subject, null);

  const defaults = await listAdminNotificationTemplates(
    createSession(() =>
      envelope({
        templates: {
          results: [],
          page: 1,
          limit: 25,
          totalPages: 0,
          totalResults: 0,
        },
      })
    ),
    {}
  );

  assert.equal(defaults.page, 1);
  assert.equal(defaults.limit, 25);
  assert.equal(defaults.totalPages, 0);
  assert.equal(defaults.totalResults, 0);

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });

  await rejectsValidation(
    listAdminNotificationTemplates(invalid, { channel: 'push' }),
    'channel'
  );
  await rejectsValidation(
    listAdminNotificationTemplates(invalid, { limit: '101' }),
    'limit'
  );
  await rejectsValidation(
    listAdminNotificationTemplates(invalid, { page: '0' }),
    'page'
  );
  assert.equal(invalid.calls.length, 0);
});

test('listAdminNotificationTemplates rejects missing or malformed success envelopes', async () => {
  const badPayloads = [
    null,
    undefined,
    [],
    {},
    { templates: { results: [] } },
    { status: 'error', templates: { results: [] } },
    { status: 'success' },
    { status: 'success', templates: [] },
    { status: 'success', templates: {} },
    { status: 'success', templates: { results: 'nope' } },
    { status: 'success', templates: { results: [null] } },
    { status: 'success', templates: { results: [[]] } },
  ];

  for (const data of badPayloads) {
    const session = createSession(() => ({ ok: true, data }));

    await rejectsBadGateway(listAdminNotificationTemplates(session, {}));
  }
});

test('getAdminNotificationTemplate validates ids before upstream and maps the template', async () => {
  const valid = createSession((path) => {
    assert.equal(path, `/v1/admin/notification-templates/${TEMPLATE_ID}`);
    return envelope({ template: TEMPLATE });
  });

  const template = await getAdminNotificationTemplate(valid, TEMPLATE_ID);

  assert.equal(valid.calls.length, 1);
  assert.equal(template.id, TEMPLATE_ID);
  assert.equal(template.key, 'booking.confirmation');
  assert.equal(template.version, 2);
  assert.equal(template.status, 'published');
  assert.deepEqual(template.variables, ['customerName', 'bookingReference']);
  assert.equal(template.publishedAt, '2026-12-01T10:00:00.000Z');
  assert.equal(template.createdAt, null);

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });

  for (const badId of ['', 'nope', 'a'.repeat(23), 'g'.repeat(24), undefined]) {
    await rejectsValidation(
      getAdminNotificationTemplate(invalid, badId),
      'templateId'
    );
  }
  assert.equal(invalid.calls.length, 0);

  for (const data of [
    null,
    {},
    { status: 'error', template: TEMPLATE },
    { status: 'success' },
    { status: 'success', template: null },
    { status: 'success', template: [] },
  ]) {
    await rejectsBadGateway(
      getAdminNotificationTemplate(createSession(() => ({ ok: true, data })), TEMPLATE_ID)
    );
  }
});

test('getAdminNotificationTemplate propagates upstream errors and 401 sessions', async () => {
  const notFound = new AdminBffError(
    'Notification template not found',
    404,
    'NOTIFICATION_TEMPLATE_NOT_FOUND'
  );
  const session = createSession(() => {
    throw notFound;
  });

  await assert.rejects(
    () => getAdminNotificationTemplate(session, TEMPLATE_ID),
    (error) => {
      assert.equal(error, notFound);
      assert.equal(error.status, 404);
      assert.equal(error.errorCode, 'NOTIFICATION_TEMPLATE_NOT_FOUND');
      return true;
    }
  );

  const unauthorized = createSession(() => ({ ok: false, unauthorized: true }));

  await assert.rejects(
    () => getAdminNotificationTemplate(unauthorized, TEMPLATE_ID),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 401);
      return true;
    }
  );
});

test('createAdminNotificationTemplate validates fields, forwards a clean body and adds an idempotency key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, '/v1/admin/notification-templates');
    assert.equal(options.method, 'POST');
    return envelope({ template: { ...TEMPLATE, status: 'draft', version: 3 } });
  });

  const template = await createAdminNotificationTemplate(
    session,
    validCreateInput({ unknownField: 'never forwarded' })
  );

  assert.equal(session.calls.length, 1);

  const options = session.calls[0].options;

  assert.deepEqual(options.body, {
    key: 'booking.confirmation',
    channel: 'email',
    locale: 'en',
    subject: 'Hello {{customerName}}',
    text: 'Your booking {{bookingReference}} is confirmed.',
    html: '<p>Hi {{customerName}}</p>',
    variables: ['customerName', 'booking.reference'],
  });
  assert.equal('unknownField' in options.body, false);
  assert.ok(options.headers && options.headers['Idempotency-Key']);
  assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
  assert.equal(template.id, TEMPLATE_ID);
  assert.equal(template.status, 'draft');

  // A missing locale defaults to English and optional fields become null.
  const defaulted = createSession((path, options) => {
    assert.equal(options.body.locale, 'en');
    assert.equal(options.body.subject, null);
    assert.equal(options.body.html, null);
    assert.deepEqual(options.body.variables, []);
    return envelope({ template: TEMPLATE });
  });

  await createAdminNotificationTemplate(defaulted, {
    key: 'plain.text',
    channel: 'sms',
    text: 'Hello',
  });

  // Each submitted mutation gets a fresh idempotency key.
  await createAdminNotificationTemplate(session, validCreateInput());
  assert.notEqual(
    session.calls[0].options.headers['Idempotency-Key'],
    session.calls[1].options.headers['Idempotency-Key']
  );
  assert.match(session.calls[1].options.headers['Idempotency-Key'], UUID_PATTERN);

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });

  await rejectsValidation(
    createAdminNotificationTemplate(invalid, {}),
    'key'
  );
  await rejectsValidation(
    createAdminNotificationTemplate(invalid, validCreateInput({ channel: 'push' })),
    'channel'
  );
  await rejectsValidation(
    createAdminNotificationTemplate(invalid, validCreateInput({ locale: 'english' })),
    'locale'
  );
  await rejectsValidation(
    createAdminNotificationTemplate(invalid, validCreateInput({ text: '' })),
    'text'
  );
  await rejectsValidation(
    createAdminNotificationTemplate(
      invalid,
      validCreateInput({ variables: 'customerName, customerName' })
    ),
    'variables'
  );
  assert.equal(invalid.calls.length, 0);

  for (const data of [
    null,
    {},
    { status: 'error', template: TEMPLATE },
    { status: 'success' },
    { status: 'success', template: null },
    { status: 'success', template: [] },
  ]) {
    await rejectsBadGateway(
      createAdminNotificationTemplate(
        createSession(() => ({ ok: true, data })),
        validCreateInput()
      )
    );
  }
});

test('createAdminNotificationTemplate propagates upstream version conflicts', async () => {
  const conflict = new AdminBffError(
    'Template version already exists',
    409,
    'TEMPLATE_VERSION_CONFLICT'
  );
  const session = createSession(() => {
    throw conflict;
  });

  await assert.rejects(
    () => createAdminNotificationTemplate(session, validCreateInput()),
    (error) => {
      assert.equal(error, conflict);
      assert.equal(error.status, 409);
      assert.equal(error.errorCode, 'TEMPLATE_VERSION_CONFLICT');
      return true;
    }
  );
});

test('updateAdminNotificationTemplate validates the id first, then the partial body', async () => {
  const invalidId = createSession(() => {
    throw new Error('should not be called');
  });

  await rejectsValidation(
    updateAdminNotificationTemplate(invalidId, 'not-an-id', { text: 'Hello' }),
    'templateId'
  );
  await rejectsValidation(
    updateAdminNotificationTemplate(invalidId, TEMPLATE_ID, {}),
    '_form'
  );
  await rejectsValidation(
    updateAdminNotificationTemplate(invalidId, TEMPLATE_ID, { text: '   ' }),
    'text'
  );
  assert.equal(invalidId.calls.length, 0);

  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/notification-templates/${TEMPLATE_ID}`);
    assert.equal(options.method, 'PATCH');
    return envelope({ template: { ...TEMPLATE, status: 'draft', version: 3 } });
  });

  const template = await updateAdminNotificationTemplate(session, TEMPLATE_ID, {
    subject: '  Updated subject  ',
    variables: 'customerName, booking.reference',
    key: 'must.not.change',
    channel: 'sms',
    html: null,
  });

  const options = session.calls[0].options;

  assert.deepEqual(options.body, {
    subject: 'Updated subject',
    html: null,
    variables: ['customerName', 'booking.reference'],
  });
  assert.equal('key' in options.body, false);
  assert.equal('channel' in options.body, false);
  assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
  assert.equal(template.id, TEMPLATE_ID);

  for (const data of [
    null,
    {},
    { status: 'error', template: TEMPLATE },
    { status: 'success' },
    { status: 'success', template: [] },
  ]) {
    await rejectsBadGateway(
      updateAdminNotificationTemplate(
        createSession(() => ({ ok: true, data })),
        TEMPLATE_ID,
        { text: 'Hello' }
      )
    );
  }
});

test('updateAdminNotificationTemplate propagates the immutable conflict', async () => {
  const immutable = new AdminBffError(
    'Only draft templates can be edited',
    409,
    'NOTIFICATION_TEMPLATE_IMMUTABLE'
  );
  const session = createSession(() => {
    throw immutable;
  });

  await assert.rejects(
    () =>
      updateAdminNotificationTemplate(session, TEMPLATE_ID, {
        text: 'Hello',
      }),
    (error) => {
      assert.equal(error, immutable);
      assert.equal(error.errorCode, 'NOTIFICATION_TEMPLATE_IMMUTABLE');
      return true;
    }
  );
});

test('publish and archive validate ids, POST with idempotency keys and unwrap the template', async () => {
  for (const [operation, suffix, upstreamStatus] of [
    [publishAdminNotificationTemplate, 'publish', 'draft'],
    [archiveAdminNotificationTemplate, 'archive', 'archived'],
  ]) {
    const session = createSession((path, options) => {
      assert.equal(
        path,
        `/v1/admin/notification-templates/${TEMPLATE_ID}/${suffix}`
      );
      assert.equal(options.method, 'POST');
      assert.equal(options.body, undefined);
      return envelope({
        template: { ...TEMPLATE, status: upstreamStatus },
      });
    });

    const template = await operation(session, TEMPLATE_ID);

    assert.equal(session.calls.length, 1);
    assert.match(session.calls[0].options.headers['Idempotency-Key'], UUID_PATTERN);
    assert.equal(template.id, TEMPLATE_ID);
    assert.equal(template.status, upstreamStatus);

    const invalid = createSession(() => {
      throw new Error('should not be called');
    });

    await rejectsValidation(operation(invalid, 'bad-id'), 'templateId');
    assert.equal(invalid.calls.length, 0);

    for (const data of [
      null,
      {},
      { status: 'error', template: TEMPLATE },
      { status: 'success' },
      { status: 'success', template: null },
      { status: 'success', template: [] },
    ]) {
      await rejectsBadGateway(
        operation(createSession(() => ({ ok: true, data })), TEMPLATE_ID)
      );
    }
  }
});

test('publish and archive propagate upstream state conflicts', async () => {
  const notPublishable = new AdminBffError(
    'Only draft templates can be published',
    409,
    'NOTIFICATION_TEMPLATE_NOT_PUBLISHABLE'
  );
  const publishSession = createSession(() => {
    throw notPublishable;
  });

  await assert.rejects(
    () => publishAdminNotificationTemplate(publishSession, TEMPLATE_ID),
    (error) => {
      assert.equal(error, notPublishable);
      assert.equal(error.errorCode, 'NOTIFICATION_TEMPLATE_NOT_PUBLISHABLE');
      return true;
    }
  );

  const otherError = new AdminBffError('Nope', 500, 'SOMETHING_ELSE');
  const archiveSession = createSession(() => {
    throw otherError;
  });

  await assert.rejects(
    () => archiveAdminNotificationTemplate(archiveSession, TEMPLATE_ID),
    (error) => {
      assert.equal(error, otherError);
      return true;
    }
  );
});

test('previewAdminNotificationTemplate validates the id and object payload, then omits idempotency headers', async () => {
  const session = createSession((path, options) => {
    assert.equal(
      path,
      `/v1/admin/notification-templates/${TEMPLATE_ID}/preview`
    );
    assert.equal(options.method, 'POST');
    assert.equal(options.headers?.['Idempotency-Key'], undefined);
    return envelope({ preview: PREVIEW });
  });

  const preview = await previewAdminNotificationTemplate(session, TEMPLATE_ID, {
    payload: { customerName: 'Ada' },
  });

  assert.equal(session.calls.length, 1);
  assert.deepEqual(session.calls[0].options.body, {
    payload: { customerName: 'Ada' },
  });
  assert.equal(session.calls[0].options.headers, undefined);
  assert.deepEqual(preview, PREVIEW);

  const defaulted = createSession(() => envelope({ preview: PREVIEW }));

  await previewAdminNotificationTemplate(defaulted, TEMPLATE_ID, {});
  assert.deepEqual(defaulted.calls[0].options.body, { payload: {} });
  for (const input of [undefined, {}]) {
    await previewAdminNotificationTemplate(defaulted, TEMPLATE_ID, input);
  }

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });

  await rejectsValidation(
    previewAdminNotificationTemplate(invalid, 'not-an-id', {}),
    'templateId'
  );
  await rejectsValidation(
    previewAdminNotificationTemplate(invalid, TEMPLATE_ID, {
      payload: '{"customerName":"Ada"}',
    }),
    'payload'
  );
  await rejectsValidation(
    previewAdminNotificationTemplate(invalid, TEMPLATE_ID, { payload: [] }),
    'payload'
  );
  assert.equal(invalid.calls.length, 0);

  for (const data of [
    null,
    {},
    { status: 'error', preview: PREVIEW },
    { status: 'success' },
    { status: 'success', preview: null },
    { status: 'success', preview: [] },
  ]) {
    await rejectsBadGateway(
      previewAdminNotificationTemplate(
        createSession(() => ({ ok: true, data })),
        TEMPLATE_ID,
        {}
      )
    );
  }
});

test('previewAdminNotificationTemplate propagates upstream failures', async () => {
  const missing = new AdminBffError(
    'Notification template not found',
    404,
    'NOTIFICATION_TEMPLATE_NOT_FOUND'
  );
  const session = createSession(() => {
    throw missing;
  });

  await assert.rejects(
    () => previewAdminNotificationTemplate(session, TEMPLATE_ID, {}),
    (error) => {
      assert.equal(error, missing);
      return true;
    }
  );
});

test('resendAdminNotificationTemplate validates recipient and payload shape before upstream', async () => {
  const invalid = createSession(() => {
    throw new Error('should not be called');
  });

  await rejectsValidation(
    resendAdminNotificationTemplate(invalid, 'bad-id', {
      recipient: 'traveller@example.com',
    }),
    'templateId'
  );

  for (const recipient of [undefined, '', 'ab', 'r'.repeat(255), '   ']) {
    await rejectsValidation(
      resendAdminNotificationTemplate(invalid, TEMPLATE_ID, { recipient }),
      'recipient'
    );
  }
  await rejectsValidation(
    resendAdminNotificationTemplate(invalid, TEMPLATE_ID, {
      recipient: 'traveller@example.com',
      payload: 'nope',
    }),
    'payload'
  );
  assert.equal(invalid.calls.length, 0);

  const session = createSession((path, options) => {
    assert.equal(
      path,
      `/v1/admin/notification-templates/${TEMPLATE_ID}/resend`
    );
    assert.equal(options.method, 'POST');
    return envelope({ notification: NOTIFICATION });
  });

  const notification = await resendAdminNotificationTemplate(
    session,
    TEMPLATE_ID,
    {
      recipient: '  traveller@example.com  ',
      payload: { customerName: 'Ada' },
      extra: 'never forwarded',
    }
  );

  assert.equal(session.calls.length, 1);
  assert.deepEqual(session.calls[0].options.body, {
    recipient: 'traveller@example.com',
    payload: { customerName: 'Ada' },
  });
  assert.match(session.calls[0].options.headers['Idempotency-Key'], UUID_PATTERN);
  assert.equal(notification.id, NOTIFICATION_ID);
  assert.equal(notification.status, 'pending');
  assert.equal(notification.recipient, 'traveller@example.com');
  assert.equal(notification.template, 'booking.confirmation');
  assert.equal(notification.createdAt, '2026-12-21T02:00:00.000Z');

  const defaulted = createSession(() => envelope({ notification: NOTIFICATION }));

  await resendAdminNotificationTemplate(defaulted, TEMPLATE_ID, {
    recipient: '+263771234567',
  });
  assert.deepEqual(defaulted.calls[0].options.body, {
    recipient: '+263771234567',
    payload: {},
  });

  // New invocation, new idempotency key.
  await resendAdminNotificationTemplate(session, TEMPLATE_ID, {
    recipient: 'traveller@example.com',
  });
  assert.notEqual(
    session.calls[0].options.headers['Idempotency-Key'],
    session.calls[1].options.headers['Idempotency-Key']
  );

  for (const data of [
    null,
    {},
    { status: 'error', notification: NOTIFICATION },
    { status: 'success' },
    { status: 'success', notification: null },
    { status: 'success', notification: [] },
  ]) {
    await rejectsBadGateway(
      resendAdminNotificationTemplate(
        createSession(() => ({ ok: true, data })),
        TEMPLATE_ID,
        { recipient: 'traveller@example.com' }
      )
    );
  }
});

test('resendAdminNotificationTemplate propagates publish-state and recipient errors', async () => {
  const notPublished = new AdminBffError(
    'Only published templates can be sent',
    409,
    'NOTIFICATION_TEMPLATE_NOT_PUBLISHED'
  );
  const first = createSession(() => {
    throw notPublished;
  });

  await assert.rejects(
    () =>
      resendAdminNotificationTemplate(first, TEMPLATE_ID, {
        recipient: 'traveller@example.com',
      }),
    (error) => {
      assert.equal(error, notPublished);
      assert.equal(error.errorCode, 'NOTIFICATION_TEMPLATE_NOT_PUBLISHED');
      return true;
    }
  );

  const badRecipient = new AdminBffError(
    'A valid email recipient is required',
    400,
    'TEMPLATE_RECIPIENT_INVALID'
  );
  const second = createSession(() => {
    throw badRecipient;
  });

  await assert.rejects(
    () =>
      resendAdminNotificationTemplate(second, TEMPLATE_ID, {
        recipient: 'not-an-email',
      }),
    (error) => {
      assert.equal(error, badRecipient);
      assert.equal(error.errorCode, 'TEMPLATE_RECIPIENT_INVALID');
      return true;
    }
  );
});
