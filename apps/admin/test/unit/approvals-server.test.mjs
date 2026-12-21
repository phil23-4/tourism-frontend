import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  APPROVALS_API,
  decideAdminApproval,
  getAdminApproval,
  listAdminApprovals,
} from '../../lib/approvals-server.js';

const APPROVAL_ID = 'a'.repeat(24);
const USER_ID = 'b'.repeat(24);
const OPERATION_ID = 'c'.repeat(24);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const RAW_APPROVAL = {
  _id: APPROVAL_ID,
  action: 'deletion_batches.restore',
  resourceType: 'bulk_operation',
  resourceIds: [OPERATION_ID],
  operation: OPERATION_ID,
  payload: { selection: { batchId: 'batch-1' } },
  payloadHash: 'hash-value',
  requestedBy: { _id: USER_ID, username: 'ops-admin', email: 'ops@example.com' },
  reason: 'Restore an accidental deletion',
  requiredApprovals: 1,
  approvals: [{ user: 'd'.repeat(24), at: '2026-12-21T10:00:00.000Z' }],
  status: 'pending',
  expiresAt: '2026-12-22T10:00:00.000Z',
  decidedAt: null,
  decidedBy: null,
  decisionReason: null,
  createdAt: '2026-12-21T09:00:00.000Z',
  __v: 0,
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

test('listAdminApprovals builds the API query and normalizes ids', async () => {
  const session = createSession((path) => {
    assert.ok(path.startsWith(`${APPROVALS_API}?`));
    assert.match(path, /status=pending/);
    assert.match(path, /action=deletion_batches.restore/);
    assert.match(path, new RegExp(`operation=${OPERATION_ID}`));
    assert.match(path, /page=2/);
    assert.match(path, /limit=10/);

    return envelope({
      approvals: {
        results: [RAW_APPROVAL],
        page: '2',
        limit: '10',
        totalPages: '4',
        totalResults: '31',
      },
    });
  });

  const result = await listAdminApprovals(session, {
    status: 'pending',
    action: 'deletion_batches.restore',
    operation: OPERATION_ID,
    page: '2',
    limit: '10',
  });

  assert.equal(result.approvals.length, 1);
  assert.equal(result.approvals[0].id, APPROVAL_ID);
  assert.equal(result.approvals[0].requestedBy.id, USER_ID);
  assert.equal('_id' in result.approvals[0], false);
  assert.equal('__v' in result.approvals[0], false);
  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 4);
  assert.equal(result.totalResults, 31);
});

test('listAdminApprovals rejects invalid filters before calling the API', async () => {
  const session = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => listAdminApprovals(session, { status: 'not-a-status' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(session.calls.length, 0);
});

test('listAdminApprovals rejects a malformed API envelope', async () => {
  const session = createSession(() => ({ ok: true, data: { status: 'success' } }));

  await assert.rejects(
    () => listAdminApprovals(session, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('getAdminApproval validates an ObjectId and normalizes the approval', async () => {
  const session = createSession((path) => {
    assert.equal(path, `${APPROVALS_API}/${APPROVAL_ID}`);
    return envelope({ approval: RAW_APPROVAL });
  });

  const approval = await getAdminApproval(session, APPROVAL_ID);

  assert.equal(approval.id, APPROVAL_ID);
  assert.equal(approval.operation, OPERATION_ID);
  assert.equal(approval.requestedBy.id, USER_ID);

  const invalidSession = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => getAdminApproval(invalidSession, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalidSession.calls.length, 0);
});

test('decideAdminApproval posts a reason and an idempotency key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `${APPROVALS_API}/${APPROVAL_ID}/approve`);
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, { reason: 'Confirmed with the team' });
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({ approval: { ...RAW_APPROVAL, status: 'approved' } });
  });

  const approval = await decideAdminApproval(
    session,
    APPROVAL_ID,
    'approve',
    { reason: '  Confirmed with the team  ' }
  );

  assert.equal(approval.id, APPROVAL_ID);
  assert.equal(approval.status, 'approved');
  assert.equal(session.calls.length, 1);
});

test('decideAdminApproval rejects a rejection without a reason before the API', async () => {
  const session = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => decideAdminApproval(session, APPROVAL_ID, 'reject', {}),
    (error) =>
      error instanceof AdminBffError &&
      error.status === 400 &&
      Boolean(error.errors?.reason)
  );
  await assert.rejects(
    () => decideAdminApproval(session, 'nope', 'approve', {}),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => decideAdminApproval(session, APPROVAL_ID, 'cancel', {}),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(session.calls.length, 0);
});

test('decideAdminApproval posts a rejection with its reason', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `${APPROVALS_API}/${APPROVAL_ID}/reject`);
    assert.deepEqual(options.body, { reason: 'Not needed' });
    return envelope({
      approval: { ...RAW_APPROVAL, status: 'rejected', decisionReason: 'Not needed' },
    });
  });

  const approval = await decideAdminApproval(
    session,
    APPROVAL_ID,
    'reject',
    { reason: 'Not needed' }
  );

  assert.equal(approval.status, 'rejected');
});
