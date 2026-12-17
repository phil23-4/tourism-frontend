import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  getAdminSummary,
  listAdminNotifications,
} from '../../lib/overview-server.js';

const USER_ID = 'a'.repeat(24);
const RECORD_ID = 'b'.repeat(24);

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

test('getAdminSummary returns the summary and normalizes raw ids', async () => {
  const session = createSession((path) => {
    assert.equal(path, '/v1/admin/summary');
    return json({
      summary: {
        users: { total: 4, byRole: { admin: 1, user: 3 } },
        bookings: { total: 2, byStatus: { pending: 2 } },
        recentActivity: [
          {
            _id: 'event-1',
            action: 'content.deleted',
            resourceType: 'tour',
            resourceId: RECORD_ID,
            __v: 0,
          },
        ],
      },
    });
  });

  const summary = await getAdminSummary(session);
  assert.equal(summary.users.total, 4);
  assert.equal(summary.recentActivity[0].id, 'event-1');
  assert.equal(summary.recentActivity[0]._id, undefined);
  assert.equal(summary.recentActivity[0].__v, undefined);
});

test('getAdminSummary rejects an unexpected API shape', async () => {
  const session = createSession(() => json({ status: 'success' }));

  await assert.rejects(
    () => getAdminSummary(session),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('listAdminNotifications maps pagination and enriches actors', async () => {
  const session = createSession((path) => {
    if (path.startsWith('/v1/admin/notifications?')) {
      return json({
        notifications: {
          results: [
            {
              _id: 'event-1',
              action: 'user.updated',
              resourceType: 'user',
              resourceId: RECORD_ID,
              actorId: USER_ID,
              actorRole: 'admin',
              createdAt: '2026-12-17T12:00:00.000Z',
            },
          ],
          page: 1,
          limit: 8,
          totalPages: 2,
          totalResults: 9,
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

  const result = await listAdminNotifications(session, {
    page: '1',
    limit: '8',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/admin/notifications');
  assert.equal(url.searchParams.get('page'), '1');
  assert.equal(url.searchParams.get('limit'), '8');
  assert.equal(result.notifications[0].id, 'event-1');
  assert.equal(result.notifications[0].actor.username, 'operator');
  assert.equal(result.totalPages, 2);
  assert.equal(result.totalResults, 9);
});

test('listAdminNotifications validates queries before calling the API', async () => {
  const session = createSession(() => json({}));

  await assert.rejects(
    () => listAdminNotifications(session, { limit: '101' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(session.calls.length, 0);
});
