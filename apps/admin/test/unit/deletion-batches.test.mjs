import test from 'node:test';
import assert from 'node:assert/strict';

import {
  deletionBatchActionLabel,
  deletionBatchStatusLabel,
  deletionBatchStatusTone,
  deletionResourceStateLabel,
  deletionResourceStateTone,
  formatDeletionBatchResourceCounts,
  isDeletionBatchId,
  validateDeletionBatchActionInput,
  validateDeletionBatchListQuery,
} from '../../lib/deletion-batches.js';

const ACTOR_ID = 'a'.repeat(24);

test('deletion batch labels and tones cover API states', () => {
  assert.equal(deletionBatchStatusLabel('in_progress'), 'In progress');
  assert.equal(deletionBatchStatusTone('failed'), 'danger');
  assert.equal(deletionResourceStateLabel('restored'), 'Restored');
  assert.equal(deletionResourceStateTone('purged'), 'danger');
  assert.equal(deletionBatchActionLabel('restore'), 'Restore batch');
  assert.equal(deletionBatchActionLabel('anything'), 'Batch action');
  assert.equal(isDeletionBatchId('batch-123'), true);
  assert.equal(isDeletionBatchId(''), false);
  assert.equal(isDeletionBatchId('x'.repeat(101)), false);
});

test('validateDeletionBatchListQuery converts dates and applies defaults', () => {
  const result = validateDeletionBatchListQuery({
    status: 'completed',
    rootResourceType: 'review',
    actorId: ACTOR_ID,
    from: '2026-12-01',
    to: '2026-12-15T23:59:59.999Z',
  });

  assert.equal(result.valid, true);
  assert.equal(result.value.status, 'completed');
  assert.equal(result.value.rootResourceType, 'review');
  assert.equal(result.value.actorId, ACTOR_ID);
  assert.equal(result.value.from, '2026-12-01T00:00:00.000Z');
  assert.equal(result.value.to, '2026-12-15T23:59:59.999Z');
  assert.equal(result.value.page, 1);
  assert.equal(result.value.limit, 25);
});

test('validateDeletionBatchListQuery rejects invalid filters', () => {
  assert.ok(validateDeletionBatchListQuery({ status: 'done' }).errors.status);
  assert.ok(validateDeletionBatchListQuery({ rootResourceType: 'booking' }).errors.rootResourceType);
  assert.ok(validateDeletionBatchListQuery({ actorId: 'nope' }).errors.actorId);
  assert.ok(validateDeletionBatchListQuery({ from: 'not-a-date' }).errors.from);
  assert.ok(validateDeletionBatchListQuery({ limit: '101' }).errors.limit);
});

test('validateDeletionBatchActionInput trims an optional reason', () => {
  const result = validateDeletionBatchActionInput({ reason: '  accidental delete  ' });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, { reason: 'accidental delete' });
  assert.deepEqual(validateDeletionBatchActionInput({}).value, { reason: null });
  assert.ok(
    validateDeletionBatchActionInput({ reason: 'x'.repeat(1001) }).errors.reason
  );
});

test('formatDeletionBatchResourceCounts summarises totals and by-type counts', () => {
  assert.equal(
    formatDeletionBatchResourceCounts({ total: 3, byType: { tour: 1, review: 2 } }),
    '3 resources · tour 1, review 2'
  );
  assert.equal(formatDeletionBatchResourceCounts({ total: 1 }), '1 resource');
  assert.equal(formatDeletionBatchResourceCounts(null), '0 resources');
});
