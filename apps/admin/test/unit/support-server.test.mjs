import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  getAdminSupportTicket,
  listAdminSupportTickets,
  listSupportAssigneeOptions,
  normalizeSupportIds,
  replyToAdminSupportTicket,
  updateAdminSupportTicket,
} from '../../lib/support-server.js';

const TICKET_ID = 'a'.repeat(24);
const ASSIGNEE_ID = 'b'.repeat(24);
const USER_ID = 'c'.repeat(24);
const BOOKING_ID = 'd'.repeat(24);
const TOUR_ID = 'e'.repeat(24);
const ADMIN_ID = 'f'.repeat(24);
const MESSAGE_ID = '1'.repeat(24);
const NOTIFICATION_ID = '2'.repeat(24);
const SUPPORT_USER_A = '3'.repeat(24);
const SUPPORT_USER_B = '4'.repeat(24);
const SUPPORT_USER_C = '5'.repeat(24);
const SUPPORT_USER_D = '6'.repeat(24);

function createSession(handler) {
  const calls = [];

  return {
    calls,
    async request(path, options) {
      calls.push({ path, options });
      return handler(path, options, calls.length);
    },
  };
}

function json(data) {
  return { ok: true, data };
}

function apiError(status, errorCode) {
  const error = new Error(`API request failed with ${status}`);
  error.status = status;
  error.errorCode = errorCode;
  return error;
}

function isBffError(status, errorCode) {
  return (error) =>
    error instanceof AdminBffError &&
    error.status === status &&
    (errorCode === undefined || error.errorCode === errorCode);
}

function isApiFailure(status, errorCode) {
  return (error) =>
    Boolean(error) &&
    error.status === status &&
    (errorCode === undefined || error.errorCode === errorCode);
}

const ROLES = [
  { key: 'user', name: 'Traveller', permissions: ['booking.read'] },
  {
    key: 'support',
    name: 'Support agent',
    permissions: ['support.read', 'support.reply'],
  },
  {
    key: 'admin',
    name: 'Administrator',
    permissions: ['support.read', 'roles.read'],
  },
];

const SUPPORT_USERS = {
  a: {
    _id: SUPPORT_USER_A,
    username: 'zanele',
    email: 'zanele@example.com',
    role: 'support',
  },
  b: {
    _id: SUPPORT_USER_B,
    username: 'brian',
    email: 'brian@example.com',
  },
  c: {
    _id: SUPPORT_USER_C,
    username: 'chen',
    email: 'chen@example.com',
    role: 'support',
  },
  d: {
    _id: SUPPORT_USER_D,
    username: 'dumi',
    email: 'dumi@example.com',
    role: 'admin',
  },
};

test('normalizeSupportIds recurses through arrays and populated objects', () => {
  const normalized = normalizeSupportIds({
    _id: 'root-id',
    nested: [{ _id: 'child-id', keep: true }],
    assignee: { _id: 'assignee-id', username: 'agent-one' },
    __v: 0,
    untouched: 'value',
  });

  assert.deepEqual(normalized, {
    id: 'root-id',
    nested: [{ id: 'child-id', keep: true }],
    assignee: { id: 'assignee-id', username: 'agent-one' },
    untouched: 'value',
  });
  assert.equal(JSON.stringify(normalized).includes('"_id"'), false);
  assert.equal(JSON.stringify(normalized).includes('__v'), false);
});

test('listAdminSupportTickets validates before calling the API and forwards filters', async () => {
  let called = false;
  const invalid = createSession(() => {
    called = true;
    return json({});
  });

  await assert.rejects(
    () => listAdminSupportTickets(invalid, { email: 'nope' }),
    isBffError(400, 'VALIDATION_ERROR')
  );
  assert.equal(called, false);

  const session = createSession((path) => {
    assert.match(path, /^\/v1\/admin\/support-tickets\?/);
    return json({
      status: 'success',
      tickets: {
        results: [
          {
            _id: TICKET_ID,
            reference: 'SUP-1001',
            subject: 'Booking question',
            status: 'open',
            category: 'booking',
            priority: 'high',
            source: 'email',
            requester: {
              name: 'Tendai',
              email: 'tendai@example.com',
              phone: '+263700000000',
            },
            assignee: {
              _id: ASSIGNEE_ID,
              username: 'agent-one',
              email: 'agent@example.com',
              role: 'support',
            },
            user: {
              _id: USER_ID,
              username: 'tendai',
              email: 'tendai@example.com',
              role: 'user',
            },
            booking: {
              _id: BOOKING_ID,
              status: 'confirmed',
              paymentStatus: 'paid',
            },
            lastMessage: {
              direction: 'inbound',
              channel: 'email',
              body: 'Can you help?',
              createdAt: '2026-06-01T10:00:00.000Z',
            },
            messageCount: 3,
            createdAt: '2026-06-01T09:00:00.000Z',
            updatedAt: '2026-06-01T10:00:00.000Z',
            __v: 0,
          },
        ],
        page: 2,
        limit: 10,
        totalPages: 4,
        totalResults: 33,
      },
    });
  });

  const result = await listAdminSupportTickets(session, {
    status: 'open',
    category: 'booking',
    priority: 'high',
    source: 'email',
    assignee: ASSIGNEE_ID,
    user: USER_ID,
    booking: BOOKING_ID,
    email: '  Tendai@Example.com ',
    from: '2026-06-01',
    to: '2026-06-30',
    page: '2',
    limit: '10',
  });

  const url = new URL(session.calls[0].path, 'http://localhost');
  assert.equal(url.pathname, '/v1/admin/support-tickets');

  const expected = {
    status: 'open',
    category: 'booking',
    priority: 'high',
    source: 'email',
    assignee: ASSIGNEE_ID,
    user: USER_ID,
    booking: BOOKING_ID,
    email: 'tendai@example.com',
    from: '2026-06-01',
    to: '2026-06-30',
    page: '2',
    limit: '10',
  };

  for (const [key, value] of Object.entries(expected)) {
    assert.equal(url.searchParams.get(key), value, `query ${key}`);
  }

  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 4);
  assert.equal(result.totalResults, 33);

  const ticket = result.tickets[0];
  assert.equal(ticket.id, TICKET_ID);
  assert.equal(ticket._id, undefined);
  assert.equal(ticket.reference, 'SUP-1001');
  assert.equal(ticket.assignee.id, ASSIGNEE_ID);
  assert.equal(ticket.assignee._id, undefined);
  assert.equal(ticket.assignee.username, 'agent-one');
  assert.equal(ticket.user.id, USER_ID);
  assert.equal(ticket.booking.id, BOOKING_ID);
  assert.equal(ticket.booking.status, 'confirmed');
  assert.equal(ticket.requester.name, 'Tendai');
  assert.equal(ticket.messageCount, 3);
  assert.deepEqual(ticket.lastMessage, {
    direction: 'inbound',
    channel: 'email',
    body: 'Can you help?',
    createdAt: '2026-06-01T10:00:00.000Z',
  });
  assert.equal(JSON.stringify(result).includes('"_id"'), false);
  assert.equal(JSON.stringify(result).includes('__v'), false);
});

test('listAdminSupportTickets rejects unexpected envelopes and propagates API errors', async () => {
  const envelopes = [
    { tickets: { results: [] } },
    { status: 'success', tickets: null },
    { status: 'success', tickets: { results: 'nope' } },
    { status: 'error', tickets: { results: [] } },
    null,
  ];

  for (const data of envelopes) {
    const session = createSession(() => json(data));
    await assert.rejects(
      () => listAdminSupportTickets(session, {}),
      isBffError(502)
    );
  }

  const denied = createSession(() => {
    throw apiError(403, 'FORBIDDEN');
  });
  await assert.rejects(
    () => listAdminSupportTickets(denied, {}),
    isApiFailure(403, 'FORBIDDEN')
  );

  const unauthorized = createSession(() => ({ ok: false }));
  await assert.rejects(
    () => listAdminSupportTickets(unauthorized, {}),
    isBffError(401)
  );
});

test('getAdminSupportTicket validates ids and paging, defaults paging and normalizes rows', async () => {
  let called = false;
  const invalid = createSession(() => {
    called = true;
    return json({});
  });

  for (const [ticketId, paging] of [
    ['not-an-id', {}],
    [TICKET_ID, { messagesLimit: '101' }],
    [TICKET_ID, { messagesLimit: '0' }],
    [TICKET_ID, { messagesPage: '0' }],
    [TICKET_ID, { messagesPage: '1.5' }],
  ]) {
    await assert.rejects(
      () => getAdminSupportTicket(invalid, ticketId, paging),
      isBffError(400)
    );
  }
  assert.equal(called, false);

  const defaultPaging = createSession(() =>
    json({
      status: 'success',
      ticket: { id: TICKET_ID },
      messages: { results: [], page: 1, limit: 50, totalPages: 0, totalResults: 0 },
    })
  );
  await getAdminSupportTicket(defaultPaging, TICKET_ID, {});
  const defaultUrl = new URL(defaultPaging.calls[0].path, 'http://localhost');
  assert.equal(defaultUrl.searchParams.get('messagesPage'), '1');
  assert.equal(defaultUrl.searchParams.get('messagesLimit'), '50');

  const session = createSession((path) => {
    assert.match(path, /^\/v1\/admin\/support-tickets\//);
    return json({
      status: 'success',
      ticket: {
        id: TICKET_ID,
        reference: 'SUP-1001',
        subject: 'Help',
        status: 'open',
        priority: 'high',
        category: 'booking',
        source: 'email',
        requester: { name: 'Tendai', email: 'tendai@example.com', phone: '' },
        assignee: {
          id: ASSIGNEE_ID,
          username: 'agent-one',
          email: 'agent@example.com',
          role: 'support',
        },
        user: { _id: USER_ID, username: 'tendai' },
        booking: {
          id: BOOKING_ID,
          status: 'confirmed',
          paymentStatus: 'paid',
          totalPriceMinor: 12345,
          currency: 'USD',
          departureDate: '2026-07-01T00:00:00.000Z',
        },
        tour: { id: TOUR_ID, name: 'Victoria Falls', slug: 'victoria-falls' },
        lastMessageAt: '2026-06-01T10:00:00.000Z',
        firstResponseAt: '2026-06-01T10:30:00.000Z',
        resolvedAt: null,
        closedAt: null,
      },
      messages: {
        results: [
          {
            _id: MESSAGE_ID,
            direction: 'inbound',
            channel: 'email',
            visibility: 'customer',
            author: { _id: USER_ID, username: 'tendai', email: 'tendai@example.com' },
            authorName: null,
            from: 'tendai@example.com',
            to: 'support@example.com',
            subject: 'Help',
            body: 'line one\nline two',
            notification: {
              _id: NOTIFICATION_ID,
              status: 'queued',
              type: 'support.reply',
              channel: 'email',
              recipient: 'tendai@example.com',
            },
            sentAt: null,
            createdAt: '2026-06-01T10:00:00.000Z',
            updatedAt: '2026-06-01T10:00:00.000Z',
          },
        ],
        page: 2,
        limit: 5,
        totalPages: 3,
        totalResults: 11,
      },
    });
  });

  const result = await getAdminSupportTicket(session, TICKET_ID, {
    messagesPage: '2',
    messagesLimit: '5',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');
  assert.equal(url.pathname, `/v1/admin/support-tickets/${TICKET_ID}`);
  assert.equal(url.searchParams.get('messagesPage'), '2');
  assert.equal(url.searchParams.get('messagesLimit'), '5');

  assert.equal(result.ticket.id, TICKET_ID);
  assert.equal(result.ticket._id, undefined);
  assert.equal(result.ticket.assignee.id, ASSIGNEE_ID);
  assert.equal(result.ticket.user.id, USER_ID);
  assert.equal(result.ticket.booking.id, BOOKING_ID);
  assert.equal(result.ticket.tour.id, TOUR_ID);
  assert.equal(result.ticket.tour.name, 'Victoria Falls');

  const message = result.messages.results[0];
  assert.equal(message.id, MESSAGE_ID);
  assert.equal(message._id, undefined);
  assert.equal(message.author.id, USER_ID);
  assert.equal(message.notification.id, NOTIFICATION_ID);
  assert.equal(message.notification.status, 'queued');
  assert.equal(message.body, 'line one\nline two');
  assert.equal(message.createdAt, '2026-06-01T10:00:00.000Z');
  assert.deepEqual(
    {
      page: result.messages.page,
      limit: result.messages.limit,
      totalPages: result.messages.totalPages,
      totalResults: result.messages.totalResults,
    },
    { page: 2, limit: 5, totalPages: 3, totalResults: 11 }
  );
});

test('getAdminSupportTicket rejects unexpected detail and message envelopes', async () => {
  const envelopes = [
    { status: 'success', ticket: null, messages: { results: [] } },
    { status: 'success', ticket: { id: TICKET_ID }, messages: {} },
    { status: 'success', ticket: { id: TICKET_ID }, messages: { results: 'nope' } },
    { ticket: { id: TICKET_ID }, messages: { results: [] } },
  ];

  for (const data of envelopes) {
    const session = createSession(() => json(data));
    await assert.rejects(
      () => getAdminSupportTicket(session, TICKET_ID, {}),
      isBffError(502)
    );
  }

  const missing = createSession(() => {
    throw apiError(404, 'SUPPORT_TICKET_NOT_FOUND');
  });
  await assert.rejects(
    () => getAdminSupportTicket(missing, TICKET_ID, {}),
    isApiFailure(404, 'SUPPORT_TICKET_NOT_FOUND')
  );
});

test('replyToAdminSupportTicket validates input, sends an idempotency key and normalizes output', async () => {
  let called = false;
  const invalid = createSession(() => {
    called = true;
    return json({});
  });

  await assert.rejects(
    () => replyToAdminSupportTicket(invalid, 'bad', { body: 'Hi' }),
    isBffError(400)
  );
  await assert.rejects(
    () => replyToAdminSupportTicket(invalid, TICKET_ID, { body: '   ' }),
    isBffError(400)
  );
  await assert.rejects(
    () =>
      replyToAdminSupportTicket(invalid, TICKET_ID, {
        body: 'Hi',
        subject: 'x'.repeat(301),
      }),
    isBffError(400)
  );
  assert.equal(called, false);

  const keys = [];
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/support-tickets/${TICKET_ID}/reply`);
    assert.equal(options.method, 'POST');
    assert.equal(typeof options.headers['Idempotency-Key'], 'string');
    keys.push(options.headers['Idempotency-Key']);

    return json({
      status: 'success',
      ticket: { _id: TICKET_ID, reference: 'SUP-1001', status: 'pending' },
      message: {
        _id: MESSAGE_ID,
        direction: 'outbound',
        body: options.body.body,
        author: { _id: ASSIGNEE_ID, username: 'agent-one' },
      },
      notification: {
        _id: NOTIFICATION_ID,
        status: 'queued',
        type: 'support.reply',
      },
    });
  });

  const first = await replyToAdminSupportTicket(session, TICKET_ID, {
    body: '  Hello there  ',
    subject: '  Re: Help  ',
  });

  assert.deepEqual(session.calls[0].options.body, {
    body: 'Hello there',
    subject: 'Re: Help',
  });
  assert.equal(first.ticket.id, TICKET_ID);
  assert.equal(first.message.id, MESSAGE_ID);
  assert.equal(first.message.body, 'Hello there');
  assert.equal(first.message.author.id, ASSIGNEE_ID);
  assert.equal(first.notification.id, NOTIFICATION_ID);
  assert.equal(JSON.stringify(first).includes('"_id"'), false);

  await replyToAdminSupportTicket(session, TICKET_ID, { body: 'Second' });
  assert.deepEqual(session.calls[1].options.body, { body: 'Second' });
  assert.notEqual(keys[0], keys[1]);
  assert.match(
    keys[0],
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  );

  const nullSubject = createSession(() =>
    json({
      status: 'success',
      ticket: { id: TICKET_ID },
      message: { id: MESSAGE_ID },
      notification: null,
    })
  );
  const nullSubjectResult = await replyToAdminSupportTicket(
    nullSubject,
    TICKET_ID,
    { body: 'Hi', subject: null }
  );
  assert.deepEqual(nullSubject.calls[0].options.body, {
    body: 'Hi',
    subject: null,
  });
  assert.equal(nullSubjectResult.notification, null);
});

test('replyToAdminSupportTicket rejects unexpected reply envelopes', async () => {
  const base = {
    ticket: { id: TICKET_ID },
    message: { id: MESSAGE_ID },
    notification: null,
  };
  const envelopes = [
    base,
    { ...base, status: 'success', ticket: null },
    { ...base, status: 'success', message: null },
    { ...base, status: 'success', notification: 'nope' },
    { ...base, status: 'error' },
  ];

  for (const data of envelopes) {
    const session = createSession(() => json(data));
    await assert.rejects(
      () => replyToAdminSupportTicket(session, TICKET_ID, { body: 'Hi' }),
      isBffError(502)
    );
  }

  const closed = createSession(() => {
    throw apiError(409, 'SUPPORT_TICKET_CLOSED');
  });
  await assert.rejects(
    () => replyToAdminSupportTicket(closed, TICKET_ID, { body: 'Hi' }),
    isApiFailure(409, 'SUPPORT_TICKET_CLOSED')
  );
});

test('updateAdminSupportTicket validates workflow input and PATCHes the ticket', async () => {
  let called = false;
  const invalid = createSession(() => {
    called = true;
    return json({});
  });

  for (const [ticketId, input] of [
    ['bad', { status: 'open' }],
    [TICKET_ID, {}],
    [TICKET_ID, { status: 'bogus' }],
    [TICKET_ID, { expectedStatus: 'bogus' }],
    [TICKET_ID, { assigneeId: 'bad' }],
    [TICKET_ID, { status: 'open', subject: 'not allowed' }],
  ]) {
    await assert.rejects(
      () => updateAdminSupportTicket(invalid, ticketId, input),
      isBffError(400)
    );
  }
  assert.equal(called, false);

  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/support-tickets/${TICKET_ID}`);
    assert.equal(options.method, 'PATCH');
    return json({
      status: 'success',
      ticket: {
        _id: TICKET_ID,
        status: 'resolved',
        priority: 'urgent',
        assignee: { _id: ASSIGNEE_ID, username: 'agent-one' },
      },
    });
  });

  const result = await updateAdminSupportTicket(session, TICKET_ID, {
    status: 'resolved',
    expectedStatus: 'open',
    priority: 'urgent',
    assigneeId: ASSIGNEE_ID,
  });

  assert.deepEqual(session.calls[0].options.body, {
    status: 'resolved',
    expectedStatus: 'open',
    priority: 'urgent',
    assigneeId: ASSIGNEE_ID,
  });
  assert.equal(result.ticket.id, TICKET_ID);
  assert.equal(result.ticket._id, undefined);
  assert.equal(result.ticket.status, 'resolved');
  assert.equal(result.ticket.priority, 'urgent');
  assert.equal(result.ticket.assignee.id, ASSIGNEE_ID);

  const unassign = createSession(() =>
    json({
      status: 'success',
      ticket: { id: TICKET_ID, assignee: null },
    })
  );
  const unassigned = await updateAdminSupportTicket(unassign, TICKET_ID, {
    assigneeId: null,
    expectedStatus: 'open',
  });
  assert.deepEqual(unassign.calls[0].options.body, {
    assigneeId: null,
    expectedStatus: 'open',
  });
  assert.equal(unassigned.ticket.assignee, null);

  const stale = createSession(() => {
    throw apiError(409, 'SUPPORT_TICKET_STALE');
  });
  await assert.rejects(
    () =>
      updateAdminSupportTicket(stale, TICKET_ID, {
        status: 'resolved',
        expectedStatus: 'open',
      }),
    isApiFailure(409, 'SUPPORT_TICKET_STALE')
  );
});

test('updateAdminSupportTicket rejects unexpected update envelopes', async () => {
  const envelopes = [
    { ticket: { id: TICKET_ID } },
    { status: 'success', ticket: null },
    { status: 'success' },
    { status: 'error', ticket: { id: TICKET_ID } },
  ];

  for (const data of envelopes) {
    const session = createSession(() => json(data));
    await assert.rejects(
      () => updateAdminSupportTicket(session, TICKET_ID, { status: 'open' }),
      isBffError(502)
    );
  }
});

test('listSupportAssigneeOptions aggregates users from roles that grant support.read', async () => {
  const session = createSession((path) => {
    if (path === '/v1/admin/roles') return json({ roles: ROLES });

    const url = new URL(path, 'http://localhost');
    assert.equal(url.pathname, '/v1/users');
    const role = url.searchParams.get('role');
    const page = url.searchParams.get('page');

    assert.equal(url.searchParams.get('limit'), '100');
    assert.equal(url.searchParams.get('sortBy'), 'username:asc');
    assert.notEqual(role, 'user');

    if (role === 'support' && page === '1') {
      return json({
        users: {
          results: [SUPPORT_USERS.a, SUPPORT_USERS.b],
          totalPages: 2,
        },
      });
    }

    if (role === 'support' && page === '2') {
      return json({
        users: { results: [SUPPORT_USERS.c], totalPages: 2 },
      });
    }

    if (role === 'admin' && page === '1') {
      return json({
        users: {
          results: [SUPPORT_USERS.a, SUPPORT_USERS.d],
          totalPages: 1,
        },
      });
    }

    throw new Error(`Unexpected request: ${path}`);
  });

  const result = await listSupportAssigneeOptions(session);

  assert.equal(result.unavailable, undefined);
  assert.equal(session.calls.length, 4);
  assert.equal(session.calls[0].path, '/v1/admin/roles');
  assert.equal(
    session.calls.some((call) => call.path.includes('role=user')),
    false
  );

  const ids = result.assignees.map((assignee) => assignee.id).sort();
  assert.deepEqual(
    ids,
    [SUPPORT_USER_A, SUPPORT_USER_B, SUPPORT_USER_C, SUPPORT_USER_D].sort()
  );

  const names = result.assignees.map((assignee) => assignee.name);
  assert.deepEqual(
    names,
    [...names].sort((a, b) =>
      a.localeCompare(b, 'en', { sensitivity: 'base' })
    )
  );

  const byId = new Map(
    result.assignees.map((assignee) => [assignee.id, assignee])
  );
  assert.deepEqual(byId.get(SUPPORT_USER_A), {
    id: SUPPORT_USER_A,
    username: 'zanele',
    email: 'zanele@example.com',
    role: 'support',
    name: 'zanele',
  });
  assert.equal(byId.get(SUPPORT_USER_B).role, 'support');
  assert.equal(byId.get(SUPPORT_USER_D).role, 'admin');
  assert.deepEqual(Object.keys(byId.get(SUPPORT_USER_A)).sort(), [
    'email',
    'id',
    'name',
    'role',
    'username',
  ]);
});

test('listSupportAssigneeOptions adds the signed-in admin when supplied and permitted', async () => {
  const sessionHandler = (path) => {
    if (path === '/v1/admin/roles') return json({ roles: ROLES });
    const url = new URL(path, 'http://localhost');
    if (url.searchParams.get('role') === 'support') {
      return json({ users: { results: [SUPPORT_USERS.a], totalPages: 1 } });
    }
    return json({ users: { results: [SUPPORT_USERS.d], totalPages: 1 } });
  };

  const withAdmin = createSession(sessionHandler);
  const result = await listSupportAssigneeOptions(withAdmin, {
    id: ADMIN_ID,
    username: 'root',
    email: 'root@example.com',
    role: 'admin',
    permissions: ['support.read'],
  });

  const self = result.assignees.find((assignee) => assignee.id === ADMIN_ID);
  assert.deepEqual(self, {
    id: ADMIN_ID,
    username: 'root',
    email: 'root@example.com',
    role: 'admin',
    name: 'root',
  });

  const withoutPermission = createSession(sessionHandler);
  const notEligible = await listSupportAssigneeOptions(withoutPermission, {
    id: ADMIN_ID,
    username: 'root',
    email: 'root@example.com',
    role: 'admin',
    permissions: ['reports.read'],
  });
  assert.equal(
    notEligible.assignees.some((assignee) => assignee.id === ADMIN_ID),
    false
  );
});

test('listSupportAssigneeOptions tolerates forbidden roles and partial user failures', async () => {
  const rolesForbidden = createSession((path) => {
    assert.equal(path, '/v1/admin/roles');
    throw apiError(403, 'FORBIDDEN');
  });
  const rolesForbiddenResult = await listSupportAssigneeOptions(rolesForbidden);
  assert.deepEqual(rolesForbiddenResult, {
    assignees: [],
    unavailable: true,
  });
  assert.equal(rolesForbidden.calls.length, 1);

  const partial = createSession((path) => {
    if (path === '/v1/admin/roles') return json({ roles: ROLES });
    const url = new URL(path, 'http://localhost');

    if (url.searchParams.get('role') === 'support') {
      throw apiError(403, 'FORBIDDEN');
    }

    if (url.searchParams.get('role') === 'admin') {
      return json({
        users: { results: [SUPPORT_USERS.d], totalPages: 1 },
      });
    }

    throw new Error(`Unexpected request: ${path}`);
  });
  const partialResult = await listSupportAssigneeOptions(partial);
  assert.equal(partialResult.unavailable, true);
  assert.deepEqual(
    partialResult.assignees.map((assignee) => assignee.id),
    [SUPPORT_USER_D]
  );
  assert.equal(
    partial.calls.filter((call) => call.path.startsWith('/v1/users?')).length,
    2
  );

  const malformed = createSession((path) => {
    if (path === '/v1/admin/roles') return json({ roles: ROLES });
    return json({ users: null });
  });
  const malformedResult = await listSupportAssigneeOptions(malformed);
  assert.equal(malformedResult.unavailable, true);
  assert.deepEqual(malformedResult.assignees, []);

  const noEligible = createSession((path) => {
    assert.equal(path, '/v1/admin/roles');
    return json({
      roles: [{ key: 'user', name: 'Traveller', permissions: ['booking.read'] }],
    });
  });
  assert.deepEqual(await listSupportAssigneeOptions(noEligible), {
    assignees: [],
  });
});

test('listSupportAssigneeOptions still throws on 401 from roles or users', async () => {
  const rolesUnauthorized = createSession(() => ({ ok: false }));
  await assert.rejects(
    () => listSupportAssigneeOptions(rolesUnauthorized),
    isBffError(401)
  );

  const usersUnauthorized = createSession((path) => {
    if (path === '/v1/admin/roles') return json({ roles: ROLES });
    return { ok: false };
  });
  await assert.rejects(
    () => listSupportAssigneeOptions(usersUnauthorized),
    isBffError(401)
  );

  const malformedRoles = createSession(() => json({ roles: 'nope' }));
  assert.deepEqual(await listSupportAssigneeOptions(malformedRoles), {
    assignees: [],
    unavailable: true,
  });
});
