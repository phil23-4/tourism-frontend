import test from 'node:test';
import assert from 'node:assert/strict';

import {
  approvalActionLabel,
  approvalStatusLabel,
  approvalStatusTone,
  validateApprovalDecisionInput,
  validateApprovalListQuery,
} from '../../lib/approvals.js';

const APPROVAL_ID = 'a'.repeat(24);

test('approval labels cover statuses and known deletion-batch actions', () => {
  assert.equal(approvalStatusLabel('pending'), 'Pending');
  assert.equal(approvalStatusTone('approved'), 'positive');
  assert.equal(approvalStatusTone('expired'), 'neutral');
  assert.equal(approvalActionLabel('deletion_batches.restore'), 'Restore deletion batch');
  assert.equal(approvalActionLabel('deletion_batches.purge'), 'Purge deletion batch');
  assert.equal(approvalActionLabel('custom.action'), 'Custom Action');
  assert.equal(approvalActionLabel(''), 'Approval request');
});

test('validateApprovalListQuery trims filters and applies safe pagination defaults', () => {
  const result = validateApprovalListQuery({
    status: ' pending ',
    action: ' deletion_batches.restore ',
    operation: ` ${APPROVAL_ID} `,
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    status: 'pending',
    action: 'deletion_batches.restore',
    operation: APPROVAL_ID,
    page: 1,
    limit: 25,
  });
});

test('validateApprovalListQuery rejects unknown filters and invalid pagination', () => {
  assert.ok(validateApprovalListQuery({ status: 'done' }).errors.status);
  assert.ok(validateApprovalListQuery({ operation: 'nope' }).errors.operation);
  assert.ok(validateApprovalListQuery({ action: 'x'.repeat(101) }).errors.action);
  assert.ok(validateApprovalListQuery({ page: '0' }).errors.page);
  assert.ok(validateApprovalListQuery({ limit: '101' }).errors.limit);
  assert.equal(validateApprovalListQuery({ page: '2', limit: '100' }).valid, true);
});

test('validateApprovalDecisionInput permits an optional approval reason', () => {
  const result = validateApprovalDecisionInput({ reason: '  looks good  ' }, 'approve');

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, { reason: 'looks good' });
  assert.deepEqual(validateApprovalDecisionInput({}, 'approve').value, { reason: null });
});

test('validateApprovalDecisionInput requires a reason for rejection', () => {
  assert.equal(validateApprovalDecisionInput({}, 'reject').valid, false);
  assert.ok(validateApprovalDecisionInput({ reason: '   ' }, 'reject').errors.reason);
  assert.equal(
    validateApprovalDecisionInput({ reason: 'Duplicate record' }, 'reject').valid,
    true
  );
  assert.ok(
    validateApprovalDecisionInput({ reason: 'x'.repeat(1001) }, 'approve').errors.reason
  );
});
