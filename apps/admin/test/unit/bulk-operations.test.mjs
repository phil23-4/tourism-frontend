import test from 'node:test';
import assert from 'node:assert/strict';

import {
  approvalRequirementLabel,
  bulkOperationActionLabel,
  bulkOperationItemStatusLabel,
  bulkOperationItemStatusTone,
  bulkOperationStatusLabel,
  bulkOperationStatusTone,
  humanizeKey,
  initialSchemaValue,
  normalizeBulkAction,
  schemaHasFields,
  schemaType,
  serializeSchemaValue,
  validateBulkOperationActionInput,
  validateBulkOperationCreateInput,
  validateBulkOperationListQuery,
  validateSchemaValue,
} from '../../lib/bulk-operations.js';

const REQUESTER_ID = 'a'.repeat(24);

const SELECTION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['batchId'],
  properties: {
    batchId: { type: 'string', minLength: 1, maxLength: 100 },
  },
};

test('bulk operation labels and tones cover statuses, items and a conditional approval', () => {
  assert.equal(bulkOperationStatusLabel('partially_failed'), 'Partially failed');
  assert.equal(bulkOperationStatusTone('failed'), 'danger');
  assert.equal(bulkOperationItemStatusLabel('skipped'), 'Skipped');
  assert.equal(bulkOperationItemStatusTone('succeeded'), 'positive');
  assert.equal(bulkOperationActionLabel('deletion_batches.restore'), 'Restore deletion batch');
  assert.equal(bulkOperationActionLabel('custom.operation'), 'Custom Operation');
  assert.equal(humanizeKey('batchId'), 'Batch Id');
  assert.equal(approvalRequirementLabel('conditional'), 'Approval depends on the selection');
  assert.equal(approvalRequirementLabel(true), 'Requires approval');
  assert.equal(approvalRequirementLabel(false), 'No approval required');
});

test('validateBulkOperationListQuery trims and validates filters', () => {
  const result = validateBulkOperationListQuery({
    status: 'running',
    action: ' deletion_batches.purge ',
    requestedBy: ` ${REQUESTER_ID} `,
    page: '3',
    limit: '10',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    status: 'running',
    action: 'deletion_batches.purge',
    requestedBy: REQUESTER_ID,
    page: 3,
    limit: 10,
  });

  assert.equal(validateBulkOperationListQuery({}).value.page, 1);
  assert.equal(validateBulkOperationListQuery({}).value.limit, 25);
  assert.ok(validateBulkOperationListQuery({ status: 'done' }).errors.status);
  assert.ok(validateBulkOperationListQuery({ requestedBy: 'nope' }).errors.requestedBy);
  assert.ok(validateBulkOperationListQuery({ page: '0' }).errors.page);
});

test('validateBulkOperationCreateInput preserves structured selection/options and reason', () => {
  const result = validateBulkOperationCreateInput({
    action: ' deletion_batches.restore ',
    selection: { batchId: 'batch-1' },
    options: {},
    reason: ' Restore the misplaced tour ',
    dryRun: true,
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    action: 'deletion_batches.restore',
    selection: { batchId: 'batch-1' },
    options: {},
    reason: 'Restore the misplaced tour',
    dryRun: true,
  });

  assert.equal(validateBulkOperationCreateInput({}).valid, false);
  assert.ok(
    validateBulkOperationCreateInput({ action: 'a', selection: [] }).errors.selection
  );
  assert.ok(
    validateBulkOperationCreateInput({ action: 'a', options: 'no' }).errors.options
  );
  assert.ok(
    validateBulkOperationCreateInput({ action: 'a', reason: 'x'.repeat(1001) }).errors
      .reason
  );
});

test('validateBulkOperationActionInput limits a reason and allows omitting it', () => {
  assert.deepEqual(validateBulkOperationActionInput({}).value, { reason: null });
  assert.equal(validateBulkOperationActionInput({ reason: 'ok' }).valid, true);
  assert.ok(
    validateBulkOperationActionInput({ reason: 'x'.repeat(1001) }).errors.reason
  );
});

test('normalizeBulkAction keeps catalogue schemas and fills safe defaults', () => {
  const action = normalizeBulkAction({
    key: 'deletion_batches.restore',
    label: 'Restore deletion batch',
    resourceType: 'deletion_batch',
    permissions: ['deletionBatches.manage'],
    requiresApproval: 'conditional',
    requiredApprovals: '2',
    approvalTtlHours: '12',
    maxItems: '1000',
    supportsDryRun: true,
    selectionSchema: SELECTION_SCHEMA,
    optionsSchema: { type: 'object', additionalProperties: true },
  });

  assert.equal(action.key, 'deletion_batches.restore');
  assert.equal(action.requiresApproval, 'conditional');
  assert.equal(action.requiredApprovals, 2);
  assert.equal(action.approvalTtlHours, 12);
  assert.equal(action.maxItems, 1000);
  assert.deepEqual(action.selectionSchema, SELECTION_SCHEMA);
  assert.deepEqual(action.optionsSchema, { type: 'object', additionalProperties: true });
  assert.equal(normalizeBulkAction({}), null);
  assert.equal(normalizeBulkAction({ key: 'x' }).supportsDryRun, true);
});

test('schema helpers handle object/string/number/boolean/array shapes', () => {
  assert.equal(schemaType(SELECTION_SCHEMA), 'object');
  assert.equal(schemaType({ anyOf: [{ type: 'string' }] }), 'anyOf');
  assert.equal(schemaHasFields(SELECTION_SCHEMA), true);
  assert.equal(schemaHasFields({ type: 'object', additionalProperties: true }), false);

  assert.deepEqual(initialSchemaValue(SELECTION_SCHEMA), { batchId: '' });
  assert.deepEqual(
    initialSchemaValue({
      type: 'object',
      properties: {
        count: { type: 'integer', default: 3 },
        enabled: { type: 'boolean' },
        ids: { type: 'array', items: { type: 'string' } },
      },
    }),
    { count: 3, enabled: false, ids: [] }
  );
});

test('validateSchemaValue checks required, string length, pattern and array bounds', () => {
  assert.deepEqual(validateSchemaValue(SELECTION_SCHEMA, {}, 'selection'), {
    'selection.batchId': 'Batch Id is required',
  });
  assert.deepEqual(
    validateSchemaValue(SELECTION_SCHEMA, { batchId: 'batch-1' }, 'selection'),
    {}
  );
  assert.equal(
    validateSchemaValue(
      SELECTION_SCHEMA,
      { batchId: 'x'.repeat(101) },
      'selection'
    )['selection.batchId'],
    'Must be at most 100 characters'
  );
  assert.equal(
    validateSchemaValue(
      { type: 'object', properties: { code: { type: 'string', pattern: '^[A-Z]+$' } } },
      { code: 'lower' }
    ).code,
    'Enter a value in the expected format'
  );
  assert.equal(
    validateSchemaValue(
      { type: 'object', required: ['ids'], properties: { ids: { type: 'array', minItems: 2, items: { type: 'string' } } } },
      { ids: ['one'] }
    ).ids,
    'Add at least 2 items'
  );
  assert.deepEqual(
    validateSchemaValue({ type: 'integer', minimum: 1 }, '2.5'),
    { value: 'Enter a whole number' }
  );
  assert.deepEqual(
    validateSchemaValue({ type: 'integer', minimum: 1 }, '2'),
    {}
  );
});

test('serializeSchemaValue converts form values and drops empty optional fields', () => {
  const schema = {
    type: 'object',
    required: ['batchId', 'count', 'confirm'],
    properties: {
      batchId: { type: 'string' },
      count: { type: 'integer' },
      confirm: { type: 'boolean' },
      note: { type: 'string' },
      ids: { type: 'array', items: { type: 'integer' } },
    },
  };

  assert.deepEqual(
    serializeSchemaValue(schema, {
      batchId: ' batch-1 ',
      count: '2',
      confirm: true,
      note: '',
      ids: ['1', '2'],
    }),
    { batchId: 'batch-1', count: 2, confirm: true, ids: [1, 2] }
  );
});
