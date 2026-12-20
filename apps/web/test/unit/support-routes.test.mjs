import test from 'node:test';
import assert from 'node:assert/strict';

import createHandler from '../../pages/api/support/tickets/index.js';
import ticketHandler from '../../pages/api/support/tickets/[ticketId]/index.js';
import messagesHandler from '../../pages/api/support/tickets/[ticketId]/messages.js';

process.env.NODE_ENV = 'test';

const TICKET_ID = '64b7a2f0f1a2b3c4d5e6f711';
const GUEST_TOKEN = 'guest-token-abc123';

const USER_COOKIE = `jwt=access-1; refresh=refresh-1; user=${encodeURIComponent(
  JSON.stringify({
    id: 'u1',
    username: 'tendai',
    email: 'tendai@example.com',
    role: 'user',
  })
)}`;

const TICKET = {
  id: TICKET_ID,
  reference: 'SUP-20261220-ABCDEF1234',
  subject: 'Refund question',
  category: 'payment',
  status: 'pending',
  requester: { name: 'Tendai' },
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
  lastMessageAt: '2026-12-20T10:00:00.000Z',
  messages: [
    {
      id: 'm1',
      direction: 'inbound',
      channel: 'website',
      authorName: 'Tendai',
      subject: 'Refund question',
      body: 'Where is my refund?',
      createdAt: '2026-12-20T10:00:00.000Z',
    },
  ],
};

function mockRes() {
  return {
    headers: {},
    statusCode: 200,
    body: undefined,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return this.headers[name.toLowerCase()];
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function makeReq({
  method = 'GET',
  body,
  query = {},
  cookie,
  token,
  origin = 'https://app.test',
  host = 'app.test',
} = {}) {
  const headers = { origin, host };
  if (cookie) headers.cookie = cookie;
  if (token !== undefined) headers['x-support-access-token'] = token;

  return { method, body, query, headers, socket: {} };
}

function apiResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function guestCreate(overrides = {}, options = {}) {
  return makeReq({
    method: 'POST',
    body: {
      subject: 'Refund question',
      category: 'payment',
      message: 'Please help with my refund.',
      name: 'Tendai',
      email: 'tendai@example.com',
      phone: '+263 77 100 1001',
      ...overrides,
    },
    ...options,
  });
}

test('guest create whitelists fields, sends no credentials and returns the receipt token', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url: String(url), options });
    return apiResponse(
      {
        status: 'success',
        ticket: TICKET,
        accessToken: 'guest-token-once',
        accessTokenExpiresAt: '2027-01-19T10:00:00.000Z',
      },
      201
    );
  });

  const res = mockRes();
  await createHandler(
    guestCreate({
      status: 'closed',
      priority: 'urgent',
      assigneeId: 'staff-1',
      tags: ['vip'],
      userId: 'someone-else',
      user: 'someone-else',
      internalNote: 'hidden',
    }),
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.body.ok, true);
  assert.equal(res.body.accessToken, 'guest-token-once');
  assert.equal(res.body.accessTokenExpiresAt, '2027-01-19T10:00:00.000Z');
  assert.equal(res.body.ticket.id, TICKET_ID);

  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.endsWith('/v1/support/tickets'));
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.headers.Authorization, undefined);
  assert.equal(calls[0].options.headers['X-Support-Access-Token'], undefined);

  const forwarded = JSON.parse(calls[0].options.body);
  assert.deepEqual(forwarded, {
    subject: 'Refund question',
    category: 'payment',
    message: 'Please help with my refund.',
    name: 'Tendai',
    email: 'tendai@example.com',
    phone: '+263 77 100 1001',
  });
  assert.deepEqual(Object.keys(forwarded).sort(), [
    'category',
    'email',
    'message',
    'name',
    'phone',
    'subject',
  ]);
});

test('guest create requires an email before calling the API', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  const res = mockRes();
  await createHandler(
    makeReq({
      method: 'POST',
      body: { subject: 'Help me', message: 'Hello there' },
    }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.ok, false);
  assert.match(res.body.errors.email, /email/i);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(calls, 0);
});

test('signed-in create uses the session bearer and does not forward an email field', async (t) => {
  let seen;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = { url: String(url), options };
    return apiResponse({ status: 'success', ticket: TICKET }, 201);
  });

  const res = mockRes();
  await createHandler(
    makeReq({
      method: 'POST',
      cookie: USER_COOKIE,
      body: {
        subject: 'Account help',
        message: 'Please help me with my account.',
        email: 'someone-else@example.com',
      },
    }),
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(seen.options.headers.Authorization, 'Bearer access-1');
  assert.equal('email' in JSON.parse(seen.options.body), false);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.accessToken, undefined);
  assert.equal(res.body.accessTokenExpiresAt, undefined);
});

test('create rejects invalid input before fetching the API', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  const base = {
    subject: 'Help me',
    message: 'Hello there',
    email: 'tendai@example.com',
  };
  const cases = [
    [{ ...base, subject: 'ab' }, 'subject'],
    [{ ...base, subject: 'a'.repeat(201) }, 'subject'],
    [{ ...base, message: '   ' }, 'message'],
    [{ ...base, message: 'a'.repeat(50001) }, 'message'],
    [{ ...base, category: 'billing' }, 'category'],
    [{ ...base, name: 'a'.repeat(151) }, 'name'],
    [{ ...base, phone: '12' }, 'phone'],
    [{ ...base, email: 'nope' }, 'email'],
  ];

  for (const [body, field] of cases) {
    const res = mockRes();
    await createHandler(makeReq({ method: 'POST', body }), res);
    assert.equal(res.statusCode, 400, field);
    assert.equal(res.body.ok, false);
    assert.ok(res.body.errors[field], `expected an errors.${field}`);
  }

  const nonObject = mockRes();
  await createHandler(makeReq({ method: 'POST', body: 'not-json' }), nonObject);
  assert.equal(nonObject.statusCode, 400);

  assert.equal(calls, 0);
});

test('create refuses cross-origin posts and unsupported methods', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  const crossOrigin = mockRes();
  await createHandler(
    guestCreate({}, { origin: 'https://evil.test' }),
    crossOrigin
  );
  assert.equal(crossOrigin.statusCode, 403);

  const wrongMethod = mockRes();
  await createHandler(makeReq({ method: 'GET' }), wrongMethod);
  assert.equal(wrongMethod.statusCode, 405);
  assert.equal(wrongMethod.headers.allow, 'POST');
  assert.equal(calls, 0);
});

test('ticket routes reject invalid ids before fetching the API', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  const badGet = mockRes();
  await ticketHandler(
    makeReq({ query: { ticketId: 'not-an-object-id' }, token: GUEST_TOKEN }),
    badGet
  );
  assert.equal(badGet.statusCode, 400);

  const badReply = mockRes();
  await messagesHandler(
    makeReq({
      method: 'POST',
      query: { ticketId: '..%2Fadmin' },
      token: GUEST_TOKEN,
      body: { body: 'Hello' },
    }),
    badReply
  );
  assert.equal(badReply.statusCode, 400);

  assert.equal(calls, 0);
});

test('guest thread GET forwards only the support access token', async (t) => {
  let seen;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = { url: String(url), options };
    return apiResponse({ status: 'success', ticket: TICKET });
  });

  const res = mockRes();
  await ticketHandler(
    makeReq({ query: { ticketId: TICKET_ID }, token: GUEST_TOKEN }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.body.ok, true);
  assert.equal(res.body.ticket.id, TICKET_ID);
  assert.equal(seen.url, `https://api-tourism.onrender.com/v1/support/tickets/${TICKET_ID}`);
  assert.equal(seen.options.headers['X-Support-Access-Token'], GUEST_TOKEN);
  assert.equal(seen.options.headers.Authorization, undefined);
});

test('signed-in thread GET uses the session bearer without a guest token', async (t) => {
  let seen;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = { url: String(url), options };
    return apiResponse({ status: 'success', ticket: TICKET });
  });

  const res = mockRes();
  await ticketHandler(
    makeReq({ query: { ticketId: TICKET_ID }, cookie: USER_COOKIE }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(seen.options.headers.Authorization, 'Bearer access-1');
  assert.equal(seen.options.headers['X-Support-Access-Token'], undefined);
});

test('thread GET without a session or guest token is an indistinguishable not-found', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  const res = mockRes();
  await ticketHandler(makeReq({ query: { ticketId: TICKET_ID } }), res);

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.errorCode, 'SUPPORT_TICKET_NOT_FOUND');
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(calls, 0);
});

test('thread GET rejects an over-long access token before fetching', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  const res = mockRes();
  await ticketHandler(
    makeReq({ query: { ticketId: TICKET_ID }, token: 'x'.repeat(257) }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.equal(calls, 0);
});

test('guest reply forwards the token and only the validated body field', async (t) => {
  let seen;
  const updated = {
    ...TICKET,
    status: 'open',
    messages: [
      ...TICKET.messages,
      {
        id: 'm2',
        direction: 'inbound',
        channel: 'website',
        authorName: 'Tendai',
        subject: 'Re: Refund question',
        body: 'Any update?',
        createdAt: '2026-12-21T09:00:00.000Z',
      },
    ],
  };

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen = { url: String(url), options };
    return apiResponse(
      { status: 'success', ticket: updated, message: updated.messages[1] },
      201
    );
  });

  const res = mockRes();
  await messagesHandler(
    makeReq({
      method: 'POST',
      query: { ticketId: TICKET_ID },
      token: GUEST_TOKEN,
      body: {
        body: '  Any update?  ',
        message: 'ignored legacy field',
        status: 'closed',
        priority: 'urgent',
        assigneeId: 'staff-1',
        userId: 'someone-else',
      },
    }),
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.body.ok, true);
  assert.equal(res.body.ticket.status, 'open');
  assert.equal(res.body.message.id, 'm2');
  assert.equal(
    seen.url,
    `https://api-tourism.onrender.com/v1/support/tickets/${TICKET_ID}/messages`
  );
  assert.equal(seen.options.method, 'POST');
  assert.equal(seen.options.headers['X-Support-Access-Token'], GUEST_TOKEN);
  assert.equal(seen.options.headers.Authorization, undefined);
  assert.deepEqual(JSON.parse(seen.options.body), { body: 'Any update?' });
});

test('reply validates the body field before fetching the API', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    throw new Error('fetch should not be called');
  });

  for (const body of [
    {},
    { body: '   ' },
    { body: 'a'.repeat(50001) },
    { message: 'This is not the API field name' },
  ]) {
    const res = mockRes();
    await messagesHandler(
      makeReq({
        method: 'POST',
        query: { ticketId: TICKET_ID },
        token: GUEST_TOKEN,
        body,
      }),
      res
    );
    assert.equal(res.statusCode, 400);
    assert.ok(res.body.errors.body);
  }

  const crossOrigin = mockRes();
  await messagesHandler(
    makeReq({
      method: 'POST',
      query: { ticketId: TICKET_ID },
      token: GUEST_TOKEN,
      body: { body: 'Hello' },
      origin: 'https://evil.test',
    }),
    crossOrigin
  );
  assert.equal(crossOrigin.statusCode, 403);
  assert.equal(calls, 0);
});

test('a closed ticket reply maps 409 SUPPORT_TICKET_CLOSED and its code', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        message: 'This support ticket is closed',
        errorCode: 'SUPPORT_TICKET_CLOSED',
      },
      409
    )
  );

  const res = mockRes();
  await messagesHandler(
    makeReq({
      method: 'POST',
      query: { ticketId: TICKET_ID },
      token: GUEST_TOKEN,
      body: { body: 'One more question' },
    }),
    res
  );

  assert.equal(res.statusCode, 409);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.errorCode, 'SUPPORT_TICKET_CLOSED');
  assert.match(res.body.message, /closed/i);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('a missing or expired guest ticket maps to 404 SUPPORT_TICKET_NOT_FOUND', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        message: 'Support ticket not found',
        errorCode: 'SUPPORT_TICKET_NOT_FOUND',
      },
      404
    )
  );

  const res = mockRes();
  await ticketHandler(
    makeReq({ query: { ticketId: TICKET_ID }, token: GUEST_TOKEN }),
    res
  );

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.errorCode, 'SUPPORT_TICKET_NOT_FOUND');
  assert.match(res.body.message, /not found/i);
});

test('API rate limiting maps to 429 SUPPORT_RATE_LIMITED on thread GET and reply', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        message: 'Too many public access attempts, please try again later',
        errorCode: 'RATE_LIMITED',
      },
      429
    )
  );

  const readRes = mockRes();
  await ticketHandler(
    makeReq({ query: { ticketId: TICKET_ID }, token: GUEST_TOKEN }),
    readRes
  );
  assert.equal(readRes.statusCode, 429);
  assert.equal(readRes.body.ok, false);
  assert.equal(readRes.body.errorCode, 'SUPPORT_RATE_LIMITED');
  assert.equal(readRes.headers['retry-after'], '60');
  assert.match(readRes.body.message, /try again/i);

  const replyRes = mockRes();
  await messagesHandler(
    makeReq({
      method: 'POST',
      query: { ticketId: TICKET_ID },
      token: GUEST_TOKEN,
      body: { body: 'Hello?' },
    }),
    replyRes
  );
  assert.equal(replyRes.statusCode, 429);
  assert.equal(replyRes.body.errorCode, 'SUPPORT_RATE_LIMITED');
  assert.equal(replyRes.headers['cache-control'], 'no-store');
});
