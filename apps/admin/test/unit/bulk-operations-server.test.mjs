import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  BULK_OPERATIONS_API,
  cancelAdminBulkOperation,
  createAdminBulkOperation,
  getAdminBulkOperation,
  listAdminBulkActions,
  listAdminBulkOperations,
  retryAdminBulkOperation,
} from '../../lib/bulk-operations-server.js';

const USER_ID = 'a'.repeat(24);
const OPERATION_ID = 'b'.repeat(24);
const APPROVAL_ID = 'c'.repeat(24);
const ITEM_ID = 'd'.repeat(24);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const RAW_OPERATION = {
  _id: OPERATION_ID,
  action: 'deletion_batches.restore',
  resourceType: 'deletion_batch',
  requestedBy: { _id: USER_ID, username: 'ops-admin', email: 'ops@example.com' },
  status: 'completed',
  requiresApproval: true,
  approval: { _id: APPROVAL_ID, status: 'approved' },
  totalItems: 2,
  processedItems: 2,
  succeededItems: 2,
  failedItems: 0,
  skippedItems: 0,
  reason: 'Restore the misplaced tour',
  requestId: 'req-1',
  startedAt: '2026-12-21T10:00:00.000Z',
  finishedAt: '2026-12-21T10:01:00.000Z',
};

const RAW_ITEM = {
  _id: ITEM_ID,
  bulkOperation: OPERATION_ID,
  resourceType: 'deletion_batch',
  resourceId: 'batch-1',
  input: {},
  status: 'succeeded',
  attempts: 1,
  result: { restoredCount: 1 },
  error: null,
  startedAt: '2026-12-21T10:00:00.000Z',
  finishedAt: '2026-12-21T10:01:00.000Z',
};

const RAW_ACTION = {
  key: 'deletion_batches.restore',
  label: 'Restore deletion batch',
  description: 'Restore a soft-deleted batch through the four-eyes approval workflow.',
  resourceType: 'deletion_batch',
  permissions: ['deletionBatches.manage'],
  requiresApproval: true,
  requiredApprovals: 1,
  approvalTtlHours: 24,
  maxItems: 1000,
  supportsDryRun: true,
  selectionSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['batchId'],
    properties: { batchId: { type: 'string', minLength: 1, maxLength: 100 } },
  },
  optionsSchema: { type: 'object', additionalProperties: true },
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

test('listAdminBulkOperations maps filters, pagination and normalized ids', async () => {
  const session = createSession((path) => {
    assert.ok(path.startsWith(`${BULK_OPERATIONS_API}?`));
    assert.match(path, /status=completed/);
    assert.match(path, /action=deletion_batches.restore/);
    assert.match(path, new RegExp(`requestedBy=${USER_ID}`));
    assert.match(path, /page=2/);
    assert.match(path, /limit=10/);

    return envelope({
      operations: {
        results: [RAW_OPERATION],
        page: '2',
        limit: '10',
        totalPages: '3',
        totalResults: '21',
      },
    });
  });

  const result = await listAdminBulkOperations(session, {
    status: 'completed',
    action: 'deletion_batches.restore',
    requestedBy: USER_ID,
    page: '2',
    limit: '10',
  });

  assert.equal(result.operations.length, 1);
  assert.equal(result.operations[0].id, OPERATION_ID);
  assert.equal(result.operations[0].requestedBy.id, USER_ID);
  assert.equal(result.operations[0].approval.id, APPROVAL_ID);
  assert.equal(result.totalResults, 21);
  assert.equal(result.page, 2);
});

test('listAdminBulkOperations rejects invalid filters before calling the API', async () => {
  const session = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => listAdminBulkOperations(session, { status: 'done' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(session.calls.length, 0);
});

test('listAdminBulkActions normalizes the action catalogue', async () => {
  const session = createSession((path) => {
    assert.equal(path, `${BULK_OPERATIONS_API}/actions`);
    return envelope({ actions: [RAW_ACTION] });
  });

  const result = await listAdminBulkActions(session);

  assert.equal(result.actions.length, 1);
  assert.equal(result.actions[0].key, 'deletion_batches.restore');
  assert.equal(result.actions[0].requiresApproval, true);
  assert.deepEqual(result.actions[0].selectionSchema, RAW_ACTION.selectionSchema);

  const malformed = createSession(() => envelope({ actions: [{}] }));
  await assert.rejects(
    () => listAdminBulkActions(malformed),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('getAdminBulkOperation validates the id and normalizes operation and items', async () => {
  const session = createSession((path) => {
    assert.equal(path, `${BULK_OPERATIONS_API}/${OPERATION_ID}`);
    return envelope({ operation: RAW_OPERATION, items: [RAW_ITEM] });
  });

  const result = await getAdminBulkOperation(session, OPERATION_ID);

  assert.equal(result.operation.id, OPERATION_ID);
  assert.equal(result.operation.approval.id, APPROVAL_ID);
  assert.equal(result.items[0].id, ITEM_ID);
  assert.equal(result.items[0].resourceId, 'batch-1');

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => getAdminBulkOperation(invalid, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);
});

test('createAdminBulkOperation maps a dry-run preview', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, BULK_OPERATIONS_API);
    assert.equal(options.method, 'POST');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    assert.deepEqual(options.body, {
      action: 'deletion_batches.restore',
      selection: { batchId: 'batch-1' },
      options: {},
      reason: null,
      dryRun: true,
    });

    return envelope({
      preview: {
        preview: true,
        action: 'deletion_batches.restore',
        resourceType: 'deletion_batch',
        requiresApproval: true,
        itemCount: 1,
        items: [{ resourceType: 'deletion_batch', resourceId: 'batch-1' }],
      },
    });
  });

  const result = await createAdminBulkOperation(session, {
    action: 'deletion_batches.restore',
    selection: { batchId: 'batch-1' },
    dryRun: true,
  });

  assert.equal(result.preview.preview, true);
  assert.equal(result.preview.itemCount, 1);
  assert.equal(result.preview.items[0].resourceId, 'batch-1');
  assert.equal('operation' in result, false);
});

test('createAdminBulkOperation maps a queued operation and rejects malformed envelopes', async () => {
  const session = createSession(() =>
    envelope({
      operation: { ...RAW_OPERATION, status: 'awaiting_approval' },
    })
  );

  const result = await createAdminBulkOperation(session, {
    action: 'deletion_batches.restore',
    selection: { batchId: 'batch-1' },
  });

  assert.equal(result.operation.id, OPERATION_ID);
  assert.equal(result.operation.status, 'awaiting_approval');

  const malformed = createSession(() => envelope({}));
  await assert.rejects(
    () => createAdminBulkOperation(malformed, { action: 'deletion_batches.restore' }),
    (error) => error instanceof AdminBffError && error.status === 502
  );

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => createAdminBulkOperation(invalid, {}),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);
});

test('retryAdminBulkOperation posts a reason and returns retried count', async () => {
  let called;
  const session = createSession((path, options) => {
    called = { path, options };
    assert.equal(path, `${BULK_OPERATIONS_API}/${OPERATION_ID}/retry`);
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, { reason: 'Try again' });
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({
      operation: { ...RAW_OPERATION, status: 'queued', failedItems: 0 },
      retriedItems: '1',
    });
  });

  const result = await retryAdminBulkOperation(session, OPERATION_ID, {
    reason: 'Try again',
  });

  assert.equal(result.operation.status, 'queued');
  assert.equal(result.retriedItems, 1);
  assert.ok(called);
});

test('cancelAdminBulkOperation posts a reason and returns the operation', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `${BULK_OPERATIONS_API}/${OPERATION_ID}/cancel`);
    assert.deepEqual(options.body, { reason: null });
    return envelope({
      operation: { ...RAW_OPERATION, status: 'cancelled' },
    });
  });

  const result = await cancelAdminBulkOperation(session, OPERATION_ID, {});

  assert.equal(result.operation.status, 'cancelled');
});

test('retry and cancel reject invalid ids and oversized reasons before the API', async () => {
  const session = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => retryAdminBulkOperation(session, 'nope', {}),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => cancelAdminBulkOperation(session, OPERATION_ID, { reason: 'x'.repeat(1001) }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(session.calls.length, 0);
});
