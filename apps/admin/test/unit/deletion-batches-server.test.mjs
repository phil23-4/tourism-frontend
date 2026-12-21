import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  DELETION_BATCHES_API,
  getAdminDeletionBatch,
  listAdminDeletionBatches,
  requestAdminDeletionBatchAction,
} from '../../lib/deletion-batches-server.js';

const BATCH_ID = 'batch-123';
const ACTOR_ID = 'a'.repeat(24);
const ROOT_ID = 'b'.repeat(24);
const OPERATION_ID = 'c'.repeat(24);
const APPROVAL_ID = 'd'.repeat(24);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const RAW_BATCH = {
  _id: 'e'.repeat(24),
  batchId: BATCH_ID,
  rootResourceType: 'tour',
  rootResourceId: ROOT_ID,
  status: 'completed',
  actorId: ACTOR_ID,
  actorRole: 'admin',
  reason: 'Duplicate listing',
  createdAt: '2026-12-01T10:00:00.000Z',
  completedAt: '2026-12-01T10:01:00.000Z',
  resourceCounts: { total: 2, byType: { tour: 1, review: 1 } },
};

const RAW_DETAIL = {
  batch: RAW_BATCH,
  rootResource: {
    _id: ROOT_ID,
    resourceType: 'tour',
    state: 'deleted',
    name: 'Deleted tour',
  },
  resources: [
    {
      _id: ROOT_ID,
      resourceType: 'tour',
      state: 'deleted',
      name: 'Deleted tour',
      deletedAt: '2026-12-01T10:00:00.000Z',
    },
  ],
  summary: { total: 1, byType: { tour: 1 }, byState: { deleted: 1 } },
  auditEvents: [{ _id: 'f'.repeat(24), action: 'content.deleted', createdAt: '2026-12-01T10:00:00.000Z' }],
  auditEventCount: '1',
  restoreRequests: [{ _id: '0'.repeat(24), status: 'pending' }],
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

test('listAdminDeletionBatches builds filters and normalizes ids', async () => {
  const session = createSession((path) => {
    assert.ok(path.startsWith(`${DELETION_BATCHES_API}?`));
    assert.match(path, /status=completed/);
    assert.match(path, /rootResourceType=review/);
    assert.match(path, /actorId=a{24}/);
    assert.match(path, /from=2026-12-01T00%3A00%3A00.000Z/);
    assert.match(path, /to=2026-12-15T23%3A59%3A59.999Z/);
    assert.match(path, /page=2/);
    assert.match(path, /limit=10/);

    return envelope({
      batches: {
        results: [RAW_BATCH],
        page: '2',
        limit: '10',
        totalPages: '3',
        totalResults: '21',
      },
    });
  });

  const result = await listAdminDeletionBatches(session, {
    status: 'completed',
    rootResourceType: 'review',
    actorId: ACTOR_ID,
    from: '2026-12-01',
    to: '2026-12-15T23:59:59.999Z',
    page: '2',
    limit: '10',
  });

  assert.equal(result.batches.length, 1);
  assert.equal(result.batches[0].id, RAW_BATCH._id);
  assert.equal(result.batches[0].batchId, BATCH_ID);
  assert.equal('_id' in result.batches[0], false);
  assert.equal(result.page, 2);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);
});

test('listAdminDeletionBatches rejects invalid filters before calling the API', async () => {
  const session = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => listAdminDeletionBatches(session, { actorId: 'nope' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(session.calls.length, 0);
});

test('getAdminDeletionBatch normalizes the detail payload', async () => {
  const session = createSession((path) => {
    assert.equal(path, `${DELETION_BATCHES_API}/${BATCH_ID}`);
    return envelope({ ...RAW_DETAIL });
  });

  const detail = await getAdminDeletionBatch(session, BATCH_ID);

  assert.equal(detail.batch.id, RAW_BATCH._id);
  assert.equal(detail.rootResource.id, ROOT_ID);
  assert.equal(detail.resources[0].id, ROOT_ID);
  assert.equal(detail.auditEvents[0].id, 'f'.repeat(24));
  assert.equal(detail.restoreRequests[0].id, '0'.repeat(24));
  assert.equal(detail.auditEventCount, 1);
});

test('getAdminDeletionBatch rejects invalid or missing batch data', async () => {
  const empty = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => getAdminDeletionBatch(empty, ''),
    (error) => error instanceof AdminBffError && error.status === 400
  );

  const malformed = createSession(() => envelope({}));
  await assert.rejects(
    () => getAdminDeletionBatch(malformed, BATCH_ID),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('requestAdminDeletionBatchAction posts the reason with an idempotency key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `${DELETION_BATCHES_API}/${BATCH_ID}/restore`);
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, { reason: 'Restore the misplaced tour' });
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({
      operation: {
        _id: OPERATION_ID,
        action: 'deletion_batches.restore',
        status: 'awaiting_approval',
        approval: APPROVAL_ID,
      },
    });
  });

  const operation = await requestAdminDeletionBatchAction(
    session,
    BATCH_ID,
    'restore',
    { reason: ' Restore the misplaced tour ' }
  );

  assert.equal(operation.id, OPERATION_ID);
  assert.equal(operation.operation || operation.id, OPERATION_ID);
  assert.equal(operation.approval, APPROVAL_ID);
  assert.equal(operation.status, 'awaiting_approval');
});

test('requestAdminDeletionBatchAction validates action, id and reason', async () => {
  const session = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => requestAdminDeletionBatchAction(session, BATCH_ID, 'delete', {}),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => requestAdminDeletionBatchAction(session, '', 'restore', {}),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () =>
      requestAdminDeletionBatchAction(session, BATCH_ID, 'restore', {
        reason: 'x'.repeat(1001),
      }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(session.calls.length, 0);
});

test('requestAdminDeletionBatchAction rejects unexpected action responses', async () => {
  const session = createSession(() => envelope({}));

  await assert.rejects(
    () => requestAdminDeletionBatchAction(session, BATCH_ID, 'purge', {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});
