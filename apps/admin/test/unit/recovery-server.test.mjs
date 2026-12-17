import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  cancelAdminRestoreRequest,
  createAdminRestoreRequest,
  decideAdminRestoreRequest,
  getAdminDeletedResource,
  listAdminAuditEvents,
  listAdminDeletedResources,
  listAdminRestoreRequests,
  purgeAdminDeletedResource,
} from '../../lib/recovery-server.js';

const REQUEST_ID = 'a'.repeat(24);
const RECORD_ID = 'b'.repeat(24);
const USER_ID = 'c'.repeat(24);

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

test('restore request list, create, decide and cancel normalize ids', async () => {
  const list = createSession((path) => {
    assert.match(path, /^\/v1\/restore-requests\?/);
    return json({
      requests: [
        {
          _id: REQUEST_ID,
          resourceType: 'tour',
          resourceId: RECORD_ID,
          requestedBy: { _id: USER_ID, username: 'owner' },
          status: 'pending',
          reason: 'Need the record back',
        },
      ],
    });
  });
  const listed = await listAdminRestoreRequests(list, {
    status: 'pending',
    resourceType: 'tour',
  });
  const listUrl = new URL(list.calls[0].path, 'http://localhost');
  assert.equal(listUrl.pathname, '/v1/restore-requests');
  assert.equal(listUrl.searchParams.get('status'), 'pending');
  assert.equal(listUrl.searchParams.get('resourceType'), 'tour');
  assert.equal(listed.requests[0].id, REQUEST_ID);
  assert.equal(listed.requests[0].requestedBy.id, USER_ID);
  assert.equal(listed.requests[0]._id, undefined);

  const create = createSession((path, options) => {
    assert.equal(path, '/v1/restore-requests');
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, {
      resourceType: 'tour',
      resourceId: RECORD_ID,
      reason: 'Need the record back',
    });
    return json({
      request: {
        _id: REQUEST_ID,
        resourceType: 'tour',
        resourceId: RECORD_ID,
        status: 'pending',
      },
    });
  });
  const created = await createAdminRestoreRequest(create, {
    resourceType: 'tour',
    resourceId: RECORD_ID,
    reason: 'Need the record back',
  });
  assert.equal(created.id, REQUEST_ID);

  const decide = createSession((path, options) => {
    assert.equal(path, `/v1/restore-requests/${REQUEST_ID}`);
    assert.equal(options.method, 'PATCH');
    assert.deepEqual(options.body, {
      status: 'approved',
      decisionReason: 'Verified',
    });
    return json({
      request: { _id: REQUEST_ID, status: 'approved' },
    });
  });
  const decided = await decideAdminRestoreRequest(decide, REQUEST_ID, {
    status: 'approved',
    decisionReason: 'Verified',
  });
  assert.equal(decided.id, REQUEST_ID);

  const cancel = createSession((path, options) => {
    assert.equal(path, `/v1/restore-requests/${REQUEST_ID}`);
    assert.equal(options.method, 'DELETE');
    return json({
      request: { _id: REQUEST_ID, status: 'cancelled' },
    });
  });
  const cancelled = await cancelAdminRestoreRequest(cancel, REQUEST_ID);
  assert.equal(cancelled.status, 'cancelled');
});

test('deleted resource list, detail and purge map API responses', async () => {
  const list = createSession((path) => {
    assert.match(path, /^\/v1\/restore-requests\/deleted\?/);
    return json({
      resources: {
        results: [
          {
            _id: RECORD_ID,
            name: 'Harare',
            deletedAt: '2026-12-01T00:00:00.000Z',
            deletionBatchId: 'batch-1',
            user: { _id: USER_ID, username: 'deleter' },
          },
        ],
        page: 2,
        limit: 10,
        totalPages: 3,
        totalResults: 21,
      },
    });
  });
  const result = await listAdminDeletedResources(list, {
    resourceType: 'destination',
    page: '2',
    limit: '10',
  });
  const url = new URL(list.calls[0].path, 'http://localhost');
  assert.equal(url.pathname, '/v1/restore-requests/deleted');
  assert.equal(url.searchParams.get('resourceType'), 'destination');
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(result.resources[0].id, RECORD_ID);
  assert.equal(result.resources[0].user.id, USER_ID);
  assert.equal(result.resources[0]._id, undefined);
  assert.equal(result.totalPages, 3);

  const detail = createSession((path) => {
    assert.equal(
      path,
      `/v1/restore-requests/deleted/destination/${RECORD_ID}`
    );
    return json({
      resource: {
        _id: RECORD_ID,
        name: 'Harare',
        deletedAt: '2026-12-01T00:00:00.000Z',
        __v: 0,
      },
    });
  });
  const resource = await getAdminDeletedResource(
    detail,
    'destination',
    RECORD_ID
  );
  assert.equal(resource.id, RECORD_ID);
  assert.equal(resource.__v, undefined);

  const purge = createSession((path, options) => {
    assert.equal(
      path,
      `/v1/restore-requests/purge/user/${RECORD_ID}`
    );
    assert.equal(options.method, 'DELETE');
    return json({ purgedCount: 2 });
  });
  const purged = await purgeAdminDeletedResource(
    purge,
    'user',
    RECORD_ID
  );
  assert.deepEqual(purged, { purgedCount: 2, anonymized: false });
});

test('audit list maps filters, normalizes events and enriches actors', async () => {
  const session = createSession((path) => {
    if (path.startsWith('/v1/audit-events?')) {
      return json({
        auditEvents: {
          results: [
            {
              _id: 'event-1',
              action: 'content.deleted',
              resourceType: 'tour',
              resourceId: RECORD_ID,
              actorId: USER_ID,
              actorRole: 'admin',
              batchId: 'batch-1',
              createdAt: '2026-12-17T12:00:00.000Z',
              metadata: { child: { _id: RECORD_ID } },
            },
            {
              _id: 'event-2',
              action: 'booking.expired',
              resourceType: 'booking',
              resourceId: RECORD_ID,
              actorId: null,
              createdAt: '2026-12-17T11:00:00.000Z',
            },
          ],
          page: 1,
          limit: 25,
          totalPages: 2,
          totalResults: 26,
        },
      });
    }
    if (path === `/v1/users/${USER_ID}`) {
      return json({
        user: {
          id: USER_ID,
          username: 'operator',
          email: 'operator@example.com',
          role: 'admin',
        },
      });
    }
    throw new Error(`Unexpected request: ${path}`);
  });

  const result = await listAdminAuditEvents(session, {
    action: 'content.deleted',
    resourceType: 'tour',
    resourceId: RECORD_ID,
    batchId: 'batch-1',
    page: '1',
    limit: '25',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/audit-events');
  assert.equal(url.searchParams.get('action'), 'content.deleted');
  assert.equal(url.searchParams.get('resourceType'), 'tour');
  assert.equal(url.searchParams.get('resourceId'), RECORD_ID);
  assert.equal(url.searchParams.get('batchId'), 'batch-1');
  assert.equal(result.events[0].id, 'event-1');
  assert.equal(result.events[0].actor.username, 'operator');
  assert.equal(result.events[0].metadata.child.id, RECORD_ID);
  assert.equal(result.events[1].actor, undefined);
  assert.equal(result.totalResults, 26);
  assert.equal(result.totalPages, 2);
});

test('recovery server operations validate input and ids', async () => {
  const invalid = createSession(() => json({}));

  await assert.rejects(
    () => listAdminDeletedResources(invalid, { resourceType: 'booking' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => getAdminDeletedResource(invalid, 'user', 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => purgeAdminDeletedResource(invalid, 'user', 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () =>
      createAdminRestoreRequest(invalid, {
        resourceType: 'user',
        resourceId: RECORD_ID,
        reason: 'no',
      }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () =>
      decideAdminRestoreRequest(invalid, 'nope', {
        status: 'approved',
      }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => cancelAdminRestoreRequest(invalid, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => listAdminAuditEvents(invalid, { resourceId: 'nope' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);
});
