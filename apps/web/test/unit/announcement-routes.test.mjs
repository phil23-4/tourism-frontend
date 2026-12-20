import test from 'node:test';
import assert from 'node:assert/strict';

import announcementsHandler from '../../pages/api/account/announcements/index.js';
import markReadHandler from '../../pages/api/account/announcements/[announcementId]/read.js';
import {
  ANNOUNCEMENT_UNREAD_EVENT,
  filterAnnouncementQuery,
  formatAnnouncementDate,
  notifyAnnouncementUnread,
  readAnnouncementUnreadEvent,
  replaceAnnouncementDelivery,
  setAnnouncementReadAt,
  validateAnnouncementListQuery,
} from '../../lib/announcements.js';

process.env.NODE_ENV = 'test';

const USER_ID = '64b7a2f0f1a2b3c4d5e6f703';
const ANNOUNCEMENT_ID = '64b7a2f0f1a2b3c4d5e6f711';
const DELIVERY_ID = '64b7a2f0f1a2b3c4d5e6f721';
const OTHER_ANNOUNCEMENT_ID = '64b7a2f0f1a2b3c4d5e6f712';

const EMPTY_SESSION_COOKIE = `user=${encodeURIComponent(
  JSON.stringify({ id: USER_ID, username: 'tendai', role: 'user' })
)}`;

const USER_COOKIE = `jwt=access-1; refresh=refresh-1; user=${encodeURIComponent(
  JSON.stringify({
    id: USER_ID,
    username: 'tendai',
    email: 'tendai@example.com',
    role: 'user',
  })
)}`;

const DELIVERY = {
  id: DELIVERY_ID,
  announcementId: ANNOUNCEMENT_ID,
  title: 'Your booking is confirmed',
  body: 'Your places are held. Please check your booking details.',
  deliveredAt: '2026-12-01T10:00:00.000Z',
  readAt: null,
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
    end(body) {
      this.body = body;
      return this;
    },
  };
}

function makeReq({
  method = 'GET',
  body,
  query = {},
  cookie = USER_COOKIE,
  origin = 'https://app.test',
  host = 'app.test',
} = {}) {
  return {
    method,
    body,
    query,
    headers: { origin, host, cookie },
    socket: {},
  };
}

function apiResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('validateAnnouncementListQuery accepts the API limits and trims the cursor', () => {
  assert.deepEqual(validateAnnouncementListQuery({}), {
    valid: true,
    errors: {},
    value: {},
  });

  const valid = validateAnnouncementListQuery({
    cursor: '  abc123  ',
    limit: '50',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value, { cursor: 'abc123', limit: 50 });

  assert.equal(validateAnnouncementListQuery({ limit: '1' }).valid, true);
  assert.equal(validateAnnouncementListQuery({ limit: ' 20 ' }).value.limit, 20);
});

test('validateAnnouncementListQuery rejects limits outside 1-50 and bad cursors', () => {
  for (const limit of ['0', '51', '1.5', 'ten']) {
    const result = validateAnnouncementListQuery({ limit });
    assert.equal(result.valid, false, `limit ${limit} should fail`);
    assert.ok(result.errors.limit);
  }

  assert.equal(
    validateAnnouncementListQuery({ cursor: 'a'.repeat(513) }).valid,
    false
  );
  assert.equal(
    validateAnnouncementListQuery({ cursor: 'a'.repeat(512) }).valid,
    true
  );
  assert.equal(
    validateAnnouncementListQuery({ cursor: ['ok', 'ignored'] }).value.cursor,
    'ok'
  );
  assert.equal(validateAnnouncementListQuery({ cursor: 42 }).valid, false);
});

test('filterAnnouncementQuery encodes only cursor and limit', () => {
  assert.equal(filterAnnouncementQuery({}), '');
  assert.equal(
    filterAnnouncementQuery({ cursor: 'a b/c', limit: 20 }),
    '?cursor=a+b%2Fc&limit=20'
  );
});

test('the optimistic read helpers do not mutate the previous list', () => {
  const items = [DELIVERY, { ...DELIVERY, id: 'other', announcementId: OTHER_ANNOUNCEMENT_ID }];

  const optimistic = setAnnouncementReadAt(
    items,
    ANNOUNCEMENT_ID,
    '2026-12-02T08:00:00.000Z'
  );

  assert.notEqual(optimistic, items);
  assert.equal(optimistic[0].readAt, '2026-12-02T08:00:00.000Z');
  assert.equal(optimistic[1].readAt, null);
  assert.equal(items[0].readAt, null);

  const reconciled = replaceAnnouncementDelivery(optimistic, {
    ...DELIVERY,
    title: 'Server title',
    readAt: '2026-12-02T09:00:00.000Z',
  });

  assert.notEqual(reconciled, optimistic);
  assert.equal(reconciled[0].readAt, '2026-12-02T09:00:00.000Z');
  assert.equal(reconciled[0].title, 'Server title');
  assert.equal(reconciled[1].title, DELIVERY.title);
});

test('the unread event carries a normalised count', () => {
  const previousWindow = globalThis.window;
  const dispatched = [];

  globalThis.window = {
    dispatchEvent(event) {
      dispatched.push(event);
      return true;
    },
  };

  try {
    notifyAnnouncementUnread('3');
    assert.equal(dispatched.length, 1);
    assert.equal(dispatched[0].type, ANNOUNCEMENT_UNREAD_EVENT);
    assert.equal(readAnnouncementUnreadEvent(dispatched[0]), 3);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }

  assert.equal(readAnnouncementUnreadEvent({ detail: { unreadCount: -2 } }), 0);
  assert.equal(readAnnouncementUnreadEvent({}), 0);
  assert.doesNotThrow(() => notifyAnnouncementUnread(1));
});

test('formatAnnouncementDate handles valid and invalid values', () => {
  assert.equal(formatAnnouncementDate(null), '');
  assert.equal(formatAnnouncementDate('not-a-date'), '');
  assert.ok(formatAnnouncementDate('2026-12-01T10:00:00.000Z').length > 0);
  assert.ok(
    formatAnnouncementDate('2026-12-01T10:00:00.000Z', { time: true }).length > 0
  );
});

test('GET /api/account/announcements forwards cursor and limit with auth and no-store', async (t) => {
  let seenUrl;
  let seenOptions;

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seenUrl = String(url);
    seenOptions = options;

    return apiResponse({
      status: 'success',
      results: [DELIVERY],
      nextCursor: 'next-cursor',
      unreadCount: 4,
    });
  });

  const res = mockRes();
  await announcementsHandler(
    makeReq({ query: { cursor: 'cursor-1', limit: '20' } }),
    res
  );

  const url = new URL(seenUrl);
  assert.equal(url.pathname, '/v1/users/me/announcements');
  assert.equal(url.searchParams.get('cursor'), 'cursor-1');
  assert.equal(url.searchParams.get('limit'), '20');
  assert.deepEqual([...url.searchParams.keys()].sort(), ['cursor', 'limit']);
  assert.equal(seenOptions.headers.Authorization, 'Bearer access-1');

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.results, [DELIVERY]);
  assert.equal(res.body.nextCursor, 'next-cursor');
  assert.equal(res.body.unreadCount, 4);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('GET /api/account/announcements rejects an invalid query before calling the API', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  for (const query of [{ limit: '51' }, { limit: '0' }, { cursor: 'a'.repeat(513) }]) {
    const res = mockRes();
    await announcementsHandler(makeReq({ query }), res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.ok, false);
    assert.equal(res.headers['cache-control'], 'no-store');
  }

  assert.equal(fetchMock.mock.callCount(), 0);
});

test('GET /api/account/announcements returns 401 without a session', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called without tokens');
  });

  const res = mockRes();
  await announcementsHandler(makeReq({ cookie: EMPTY_SESSION_COOKIE }), res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.ok, false);
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('GET /api/account/announcements maps INVALID_INBOX_CURSOR to a friendly 400', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        status: 'error',
        message: 'Invalid inbox cursor',
        errorCode: 'INVALID_INBOX_CURSOR',
      },
      400
    )
  );

  const res = mockRes();
  await announcementsHandler(makeReq({ query: { cursor: 'stale' } }), res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.errorCode, 'INVALID_INBOX_CURSOR');
  assert.match(res.body.message, /inbox/i);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('POST /api/account/announcements/:id/read forwards POST and reconciles the response', async (t) => {
  let seenUrl;
  let seenOptions;

  const readDelivery = {
    ...DELIVERY,
    readAt: '2026-12-02T09:00:00.000Z',
  };

  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seenUrl = String(url);
    seenOptions = options;

    return apiResponse({
      status: 'success',
      delivery: readDelivery,
      unreadCount: 0,
    });
  });

  const res = mockRes();
  await markReadHandler(
    makeReq({
      method: 'POST',
      query: { announcementId: ANNOUNCEMENT_ID },
    }),
    res
  );

  assert.equal(new URL(seenUrl).pathname, `/v1/users/me/announcements/${ANNOUNCEMENT_ID}/read`);
  assert.equal(seenOptions.method, 'POST');
  assert.equal(seenOptions.body, undefined);
  assert.equal(seenOptions.headers.Authorization, 'Bearer access-1');

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.delivery, readDelivery);
  assert.equal(res.body.unreadCount, 0);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('POST /api/account/announcements/:id/read rejects cross-origin and invalid ids', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called');
  });

  const crossOrigin = mockRes();
  await markReadHandler(
    makeReq({
      method: 'POST',
      query: { announcementId: ANNOUNCEMENT_ID },
      origin: 'https://evil.test',
    }),
    crossOrigin
  );
  assert.equal(crossOrigin.statusCode, 403);

  const invalid = mockRes();
  await markReadHandler(
    makeReq({ method: 'POST', query: { announcementId: 'not-an-id' } }),
    invalid
  );
  assert.equal(invalid.statusCode, 400);
  assert.equal(invalid.headers['cache-control'], 'no-store');

  assert.equal(fetchMock.mock.callCount(), 0);
});

test('POST /api/account/announcements/:id/read maps INBOX_ITEM_NOT_FOUND to 404', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    apiResponse(
      {
        status: 'error',
        message: 'Announcement inbox item not found',
        errorCode: 'INBOX_ITEM_NOT_FOUND',
      },
      404
    )
  );

  const res = mockRes();
  await markReadHandler(
    makeReq({ method: 'POST', query: { announcementId: ANNOUNCEMENT_ID } }),
    res
  );

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.errorCode, 'INBOX_ITEM_NOT_FOUND');
  assert.match(res.body.message, /announcement/i);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('POST /api/account/announcements/:id/read returns 401 without a session', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('fetch should not be called without tokens');
  });

  const res = mockRes();
  await markReadHandler(
    makeReq({
      method: 'POST',
      query: { announcementId: ANNOUNCEMENT_ID },
      cookie: EMPTY_SESSION_COOKIE,
    }),
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.equal(res.headers['cache-control'], 'no-store');
});
