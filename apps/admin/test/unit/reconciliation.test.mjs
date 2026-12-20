import test from 'node:test';
import assert from 'node:assert/strict';

import {
  RECONCILIATION_CSV_TEMPLATE,
  RECONCILIATION_JSON_EXAMPLE,
  buildReconciliationExceptionListQuery,
  buildReconciliationReportListQuery,
  buildReconciliationRunListQuery,
  describeCsvRowError,
  entryTypeLabel,
  exceptionCodeLabel,
  exceptionStatusLabel,
  exceptionStatusTone,
  formatReconciliationDate,
  generateIdempotencyKey,
  isValidIdempotencyKey,
  normalizeCsvErrorDetails,
  normalizeReconciliationException,
  normalizeReconciliationIds,
  normalizeReconciliationRun,
  normalizeSettlementReport,
  parseReconciliationImportJson,
  reconciliationErrorMessage,
  reconciliationProviderLabel,
  reconciliationUserLabel,
  reportStatusLabel,
  reportStatusTone,
  runStatusLabel,
  runStatusTone,
  shouldRetainIdempotencyKey,
  validateReconciliationCsvMetadata,
  validateReconciliationExceptionListQuery,
  validateReconciliationImportInput,
  validateReconciliationReportListQuery,
  validateReconciliationResolveInput,
  validateReconciliationRunInput,
  validateReconciliationRunListQuery,
} from '../../lib/reconciliation.js';

const REPORT_ID = 'a'.repeat(24);
const RUN_ID = 'b'.repeat(24);
const EXCEPTION_ID = 'c'.repeat(24);
const USER_ID = 'd'.repeat(24);
const PAYMENT_ID = 'e'.repeat(24);

function baseImport(overrides = {}) {
  return {
    provider: 'stripe',
    periodStart: '2026-01-01T00:00:00.000Z',
    periodEnd: '2026-02-01T00:00:00.000Z',
    entries: [
      {
        providerTransactionId: 'ch_1',
        type: 'payment',
        amountMinor: 12500,
        currency: 'USD',
        status: 'settled',
        occurredAt: '2026-01-15T12:00:00.000Z',
      },
    ],
    ...overrides,
  };
}

test('reconciliation labels and tones mirror the API enums', () => {
  assert.equal(reportStatusLabel('imported'), 'Imported');
  assert.equal(reportStatusLabel('processed'), 'Processed');
  assert.equal(reportStatusTone('processed'), 'positive');
  assert.equal(reportStatusTone('failed'), 'danger');

  assert.equal(runStatusLabel('running'), 'Running');
  assert.equal(runStatusLabel('completed'), 'Completed');
  assert.equal(runStatusTone('running'), 'warning');

  assert.equal(exceptionStatusLabel('open'), 'Open');
  assert.equal(exceptionStatusLabel('resolved'), 'Resolved');
  assert.equal(exceptionStatusTone('resolved'), 'positive');
  assert.equal(exceptionCodeLabel('amount_mismatch'), 'Amount mismatch');
  assert.equal(exceptionCodeLabel('missing_ledger_entry'), 'Missing ledger entry');
  assert.equal(entryTypeLabel('refund'), 'Refund');
  assert.equal(reconciliationProviderLabel('paynow'), 'Paynow');
  assert.equal(reconciliationUserLabel({ username: 'jane', email: 'jane@example.com' }), 'jane');
  assert.equal(reconciliationUserLabel({ email: 'ops@example.com' }), 'ops@example.com');
  assert.equal(reconciliationUserLabel({ id: USER_ID }), 'User DDDDDDDD');
  assert.equal(reconciliationUserLabel(null), '');
  assert.equal(formatReconciliationDate(null), '');
  assert.equal(formatReconciliationDate('not-a-date'), '');
});

test('validateReconciliationImportInput accepts and normalizes a report', () => {
  const validation = validateReconciliationImportInput({
    provider: 'stripe',
    periodStart: '2026-01-01T00:00:00.000Z',
    periodEnd: '2026-02-01T00:00:00.000Z',
    source: '  stripe-export  ',
    metadata: { batch: 3 },
    entries: [
      {
        providerTransactionId: ' ch_1 ',
        type: 'payment',
        amountMinor: '12500',
        currency: 'USD',
        status: 'settled',
        occurredAt: '2026-01-15T12:00:00Z',
      },
      {
        providerTransactionId: ' ch_2 ',
        type: 'refund',
        amountMinor: 500,
        currency: 'ZiG',
        status: 'pending',
        occurredAt: '2026-01-16T09:00:00+02:00',
        feeMinor: '0',
        reference: ' booking ref ',
      },
    ],
  });

  assert.equal(validation.valid, true);
  assert.deepEqual(validation.errors, {});
  assert.equal(validation.value.provider, 'stripe');
  assert.equal(validation.value.periodStart, '2026-01-01T00:00:00.000Z');
  assert.equal(validation.value.source, 'stripe-export');
  assert.deepEqual(validation.value.metadata, { batch: 3 });
  assert.equal(validation.value.entries.length, 2);
  assert.equal(validation.value.entries[0].providerTransactionId, 'ch_1');
  assert.equal(validation.value.entries[0].amountMinor, 12500);
  assert.equal(validation.value.entries[0].feeMinor, 0);
  assert.equal(validation.value.entries[0].reference, null);
  assert.equal(validation.value.entries[1].occurredAt, '2026-01-16T07:00:00.000Z');
  assert.equal(validation.value.entries[1].reference, 'booking ref');
  assert.equal(validation.value.entries[1].feeMinor, 0);
});

test('import validation rejects bad periods, providers and entry counts', () => {
  const samePeriod = validateReconciliationImportInput(
    baseImport({ periodEnd: '2026-01-01T00:00:00.000Z' })
  );
  assert.equal(samePeriod.valid, false);
  assert.match(samePeriod.errors.periodEnd, /must be after period start/i);

  const badProvider = validateReconciliationImportInput(
    baseImport({ provider: 'paypal' })
  );
  assert.equal(badProvider.valid, false);
  assert.match(badProvider.errors.provider, /Stripe or Paynow/);

  const badDates = validateReconciliationImportInput(
    baseImport({ periodStart: 'not-a-date', periodEnd: '' })
  );
  assert.match(badDates.errors.periodStart, /valid period start/);
  assert.match(badDates.errors.periodEnd, /valid period end/);

  const empty = validateReconciliationImportInput(baseImport({ entries: [] }));
  assert.match(empty.errors.entries, /at least one/i);

  const tooMany = validateReconciliationImportInput(
    baseImport({
      entries: Array.from({ length: 5001 }, (_, index) => ({
        providerTransactionId: `ch_${index}`,
        type: 'payment',
        amountMinor: 100,
        currency: 'USD',
        status: 'settled',
        occurredAt: '2026-01-15T12:00:00.000Z',
      })),
    })
  );
  assert.equal(tooMany.valid, false);
  assert.match(tooMany.errors.entries, /5000/);

  const longSource = validateReconciliationImportInput(
    baseImport({ source: 'x'.repeat(255) })
  );
  assert.match(longSource.errors.source, /254/);
});

test('import validation reports entry fields and duplicate type/id pairs', () => {
  const badEntry = validateReconciliationImportInput(
    baseImport({
      entries: [
        {
          providerTransactionId: '',
          type: 'transfer',
          amountMinor: 0,
          currency: 'EUR',
          status: 'unknown',
          occurredAt: 'nope',
          feeMinor: -1,
          reference: 'r'.repeat(201),
          metadata: [],
        },
      ],
    })
  );
  assert.equal(badEntry.valid, false);
  assert.match(badEntry.errors.entries, /Entry 1:/);
  assert.match(badEntry.errors.entries, /providerTransactionId is required/);

  const badAmount = validateReconciliationImportInput(
    baseImport({
      entries: [
        {
          providerTransactionId: 'ch_2',
          type: 'payment',
          amountMinor: 1.5,
          currency: 'USD',
          status: 'settled',
          occurredAt: '2026-01-15T12:00:00.000Z',
        },
      ],
    })
  );
  assert.match(badAmount.errors.entries, /amountMinor/);

  const duplicate = validateReconciliationImportInput(
    baseImport({
      entries: [
        {
          providerTransactionId: 'ch_1',
          type: 'payment',
          amountMinor: 100,
          currency: 'USD',
          status: 'settled',
          occurredAt: '2026-01-15T12:00:00.000Z',
        },
        {
          providerTransactionId: 'ch_1',
          type: 'payment',
          amountMinor: 200,
          currency: 'USD',
          status: 'settled',
          occurredAt: '2026-01-15T12:00:00.000Z',
        },
      ],
    })
  );
  assert.equal(duplicate.valid, false);
  assert.match(duplicate.errors.entries, /duplicate type and providerTransactionId/);

  // The same transaction id is allowed for a different entry type.
  const differentType = validateReconciliationImportInput(
    baseImport({
      entries: [
        {
          providerTransactionId: 'ch_1',
          type: 'payment',
          amountMinor: 100,
          currency: 'USD',
          status: 'settled',
          occurredAt: '2026-01-15T12:00:00.000Z',
        },
        {
          providerTransactionId: 'ch_1',
          type: 'refund',
          amountMinor: 100,
          currency: 'USD',
          status: 'settled',
          occurredAt: '2026-01-15T12:00:00.000Z',
        },
      ],
    })
  );
  assert.equal(differentType.valid, true);
});

test('parseReconciliationImportJson reports syntax and shape problems', () => {
  const empty = parseReconciliationImportJson('   ');
  assert.equal(empty.valid, false);
  assert.match(empty.errors.json, /Paste a JSON/);

  const syntax = parseReconciliationImportJson('{ nope');
  assert.equal(syntax.valid, false);
  assert.match(syntax.errors.json, /not valid JSON/);

  const array = parseReconciliationImportJson('[1,2]');
  assert.equal(array.valid, false);
  assert.match(array.errors.json, /one object/);

  const valid = parseReconciliationImportJson(
    JSON.stringify(RECONCILIATION_JSON_EXAMPLE)
  );
  assert.equal(valid.valid, true);
  assert.equal(valid.value.entries.length, 1);
});

test('validateReconciliationCsvMetadata checks fields and optional source', () => {
  const valid = validateReconciliationCsvMetadata({
    provider: 'paynow',
    periodStart: '2026-03-01T00:00:00.000Z',
    periodEnd: '2026-04-01T00:00:00.000Z',
    source: '',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.value.provider, 'paynow');
  assert.equal('source' in valid.value, false);

  const withSource = validateReconciliationCsvMetadata({
    provider: 'stripe',
    periodStart: '2026-03-01T00:00:00.000Z',
    periodEnd: '2026-04-01T00:00:00.000Z',
    source: '  report.csv  ',
  });
  assert.equal(withSource.value.source, 'report.csv');

  const longSource = validateReconciliationCsvMetadata({
    provider: 'stripe',
    periodStart: '2026-03-01T00:00:00.000Z',
    periodEnd: '2026-04-01T00:00:00.000Z',
    source: 's'.repeat(255),
  });
  assert.match(longSource.errors.source, /254/);

  const badPeriod = validateReconciliationCsvMetadata({
    provider: 'stripe',
    periodStart: '2026-04-01T00:00:00.000Z',
    periodEnd: '2026-03-01T00:00:00.000Z',
  });
  assert.equal(badPeriod.valid, false);
  assert.match(badPeriod.errors.periodEnd, /after period start/);

  const missing = validateReconciliationCsvMetadata({});
  assert.match(missing.errors.provider, /Stripe or Paynow/);
});

test('reconciliation list validators enforce enums, ids and pagination', () => {
  const reports = validateReconciliationReportListQuery({
    provider: 'paynow',
    status: 'processed',
    page: '2',
    limit: '10',
  });
  assert.equal(reports.valid, true);
  assert.deepEqual(reports.value, {
    provider: 'paynow',
    status: 'processed',
    page: 2,
    limit: 10,
  });

  const all = validateReconciliationReportListQuery({});
  assert.deepEqual(all.value, { page: 1, limit: 25 });

  const badReport = validateReconciliationReportListQuery({
    provider: 'paypal',
    status: 'done',
    page: '0',
    limit: '101',
  });
  assert.equal(badReport.valid, false);
  assert.ok(badReport.errors.provider);
  assert.ok(badReport.errors.status);
  assert.ok(badReport.errors.page);
  assert.ok(badReport.errors.limit);

  const runs = validateReconciliationRunListQuery({
    status: 'completed',
    report: ` ${REPORT_ID} `,
  });
  assert.equal(runs.valid, true);
  assert.equal(runs.value.report, REPORT_ID);

  const badRun = validateReconciliationRunListQuery({
    status: 'done',
    report: 'not-an-id',
  });
  assert.equal(badRun.valid, false);
  assert.match(badRun.errors.report, /24 hexadecimal/);

  const exceptions = validateReconciliationExceptionListQuery({
    status: 'open',
    code: 'amount_mismatch',
    run: RUN_ID,
    provider: 'stripe',
  });
  assert.equal(exceptions.valid, true);
  assert.equal(exceptions.value.code, 'amount_mismatch');
  assert.equal(exceptions.value.run, RUN_ID);

  const badException = validateReconciliationExceptionListQuery({
    status: 'closed',
    code: 'nope',
    run: 'nope',
  });
  assert.equal(badException.valid, false);
  assert.ok(badException.errors.status);
  assert.ok(badException.errors.code);
  assert.ok(badException.errors.run);

  const arrayQuery = validateReconciliationReportListQuery({ status: ['imported', 'failed'] });
  assert.equal(arrayQuery.valid, true);
  assert.equal(arrayQuery.value.status, 'imported');
});

test('list query builders include only set filters', () => {
  const reportQuery = buildReconciliationReportListQuery({
    provider: 'stripe',
    status: 'imported',
    page: 3,
    limit: 10,
  });
  assert.equal(
    reportQuery,
    'page=3&limit=10&provider=stripe&status=imported'
  );

  const runQuery = buildReconciliationRunListQuery({
    report: REPORT_ID,
    status: 'completed',
    page: 1,
    limit: 25,
  });
  const runParams = new URLSearchParams(runQuery);
  assert.equal(runParams.get('report'), REPORT_ID);
  assert.equal(runParams.get('status'), 'completed');
  assert.equal(runParams.get('provider'), null);

  const exceptionQuery = buildReconciliationExceptionListQuery({
    code: 'missing_local_record',
    run: RUN_ID,
    limit: 5,
  });
  const exceptionParams = new URLSearchParams(exceptionQuery);
  assert.equal(exceptionParams.get('code'), 'missing_local_record');
  assert.equal(exceptionParams.get('run'), RUN_ID);
  assert.equal(exceptionParams.get('limit'), '5');
  assert.equal(exceptionParams.get('page'), '1');
});

test('run and resolve validators enforce ids, defaults and text limits', () => {
  const missing = validateReconciliationRunInput({});
  assert.equal(missing.valid, false);
  assert.match(missing.errors.reportId, /Enter a report id/);

  const invalid = validateReconciliationRunInput({ reportId: 'nope' });
  assert.match(invalid.errors.reportId, /24 hexadecimal/);

  const defaulted = validateReconciliationRunInput({ reportId: REPORT_ID });
  assert.equal(defaulted.valid, true);
  assert.equal(defaulted.value.includeUnreportedLocal, true);

  const excluded = validateReconciliationRunInput({
    reportId: REPORT_ID,
    includeUnreportedLocal: false,
  });
  assert.equal(excluded.value.includeUnreportedLocal, false);

  const badBoolean = validateReconciliationRunInput({
    reportId: REPORT_ID,
    includeUnreportedLocal: 'yes',
  });
  assert.ok(badBoolean.errors.includeUnreportedLocal);

  const emptyResolution = validateReconciliationResolveInput({ resolution: '   ' });
  assert.match(emptyResolution.errors.resolution, /Enter a resolution/);

  const longResolution = validateReconciliationResolveInput({
    resolution: 'x'.repeat(1001),
  });
  assert.match(longResolution.errors.resolution, /1000/);

  const resolution = validateReconciliationResolveInput({
    resolution: '  Matched a manual bank fee.  ',
  });
  assert.equal(resolution.valid, true);
  assert.equal(resolution.value.resolution, 'Matched a manual bank fee.');
});

test('normalizers accept raw Mongoose documents and convert ids recursively', () => {
  const report = normalizeSettlementReport({
    _id: REPORT_ID,
    reportKey: 'stripe:2026-01-01:2026-02-01:abc',
    provider: 'stripe',
    periodStart: '2026-01-01T00:00:00.000Z',
    periodEnd: '2026-02-01T00:00:00.000Z',
    source: 'csv-upload',
    rowCount: '4',
    checksum: 'abc',
    status: 'processed',
    importedBy: { _id: USER_ID, username: 'jane', email: 'jane@example.com' },
    importedAt: '2026-02-02T10:00:00.000Z',
    metadata: { file: { _id: 'nested' }, active: true },
    __v: 0,
  });

  assert.equal(report.id, REPORT_ID);
  assert.equal(report.rowCount, 4);
  assert.equal(report.importedBy.id, USER_ID);
  assert.equal(report.importedBy.username, 'jane');
  assert.equal(report.importedBy.email, 'jane@example.com');
  assert.equal(report.periodStart, '2026-01-01T00:00:00.000Z');
  assert.equal(report.importedAt, '2026-02-02T10:00:00.000Z');
  assert.equal(report.metadata.file.id, 'nested');
  assert.equal(report.createdAt, null);
  assert.equal(report.updatedAt, null);

  const run = normalizeReconciliationRun({
    _id: RUN_ID,
    report: {
      _id: REPORT_ID,
      provider: 'stripe',
      periodStart: '2026-01-01T00:00:00.000Z',
      periodEnd: '2026-02-01T00:00:00.000Z',
      rowCount: 4,
    },
    provider: 'stripe',
    periodStart: '2026-01-01T00:00:00.000Z',
    periodEnd: '2026-02-01T00:00:00.000Z',
    status: 'completed',
    rowCount: 4,
    matchedCount: 3,
    exceptionCount: 1,
    totals: [
      {
        currency: 'USD',
        providerMinor: '12500',
        localMinor: 12000,
        differenceMinor: 500,
      },
    ],
    startedBy: { _id: USER_ID, username: 'jane' },
    completedAt: '2026-02-02T10:05:00.000Z',
    error: null,
    metadata: {},
    __v: 0,
  });

  assert.equal(run.id, RUN_ID);
  assert.equal(run.reportId, REPORT_ID);
  assert.equal(run.report.id, REPORT_ID);
  assert.equal(run.status, 'completed');
  assert.equal(run.matchedCount, 3);
  assert.equal(run.exceptionCount, 1);
  assert.equal(run.totals[0].providerMinor, 12500);
  assert.equal(run.totals[0].differenceMinor, 500);
  assert.equal(run.startedBy.id, USER_ID);
  assert.equal(run.startedBy.username, 'jane');
  assert.equal(run.completedAt, '2026-02-02T10:05:00.000Z');
  assert.equal(run.createdAt, null);

  // A run with a bare report id still exposes the id even when not populated.
  const unpopulated = normalizeReconciliationRun({ _id: RUN_ID, report: REPORT_ID });
  assert.equal(unpopulated.reportId, REPORT_ID);
  assert.equal(unpopulated.report, null);
  assert.equal(unpopulated.status, 'running');

  const exception = normalizeReconciliationException({
    _id: EXCEPTION_ID,
    run: RUN_ID,
    report: REPORT_ID,
    provider: 'stripe',
    type: 'payment',
    code: 'amount_mismatch',
    providerTransactionId: 'ch_1',
    payment: { _id: PAYMENT_ID, providerPaymentId: 'ch_1', amountMinor: 1000 },
    refund: null,
    payout: null,
    amountMinor: 12500,
    currency: 'USD',
    expectedAmountMinor: 12500,
    actualAmountMinor: 12000,
    description: 'Provider amount differs from local amount',
    status: 'open',
    resolution: null,
    resolvedBy: null,
    resolvedAt: null,
    metadata: { providerStatus: 'settled' },
    __v: 0,
  });

  assert.equal(exception.id, EXCEPTION_ID);
  assert.equal(exception.runId, RUN_ID);
  assert.equal(exception.run, null);
  assert.equal(exception.reportId, REPORT_ID);
  assert.equal(exception.payment.id, PAYMENT_ID);
  assert.equal(exception.payment.providerPaymentId, 'ch_1');
  assert.equal(exception.paymentId, PAYMENT_ID);
  assert.equal(exception.expectedAmountMinor, 12500);
  assert.equal(exception.actualAmountMinor, 12000);
  assert.equal(exception.status, 'open');
  assert.equal(exception.resolvedAt, null);
  assert.equal(exception.createdAt, null);
  assert.deepEqual(exception.metadata, { providerStatus: 'settled' });

  const populatedException = normalizeReconciliationException({
    _id: EXCEPTION_ID,
    run: { _id: RUN_ID, status: 'completed', provider: 'stripe' },
    resolvedBy: { _id: USER_ID, email: 'ops@example.com' },
    resolvedAt: '2026-02-03T09:00:00.000Z',
    amountMinor: 0,
    expectedAmountMinor: null,
    actualAmountMinor: null,
  });

  assert.equal(populatedException.run.id, RUN_ID);
  assert.equal(populatedException.runId, RUN_ID);
  assert.equal(populatedException.resolvedBy.email, 'ops@example.com');
  assert.equal(populatedException.resolvedAt, '2026-02-03T09:00:00.000Z');
  assert.equal(populatedException.expectedAmountMinor, null);
  assert.equal(populatedException.status, 'open');
});

test('normalizeReconciliationIds rewrites _id and drops __v recursively', () => {
  const value = normalizeReconciliationIds({
    _id: 'root',
    __v: 2,
    child: { _id: 'child', name: 'one' },
    list: [{ _id: 'item', when: new Date('2026-01-01T00:00:00.000Z') }],
  });

  assert.deepEqual(value, {
    id: 'root',
    child: { id: 'child', name: 'one' },
    list: [{ id: 'item', when: '2026-01-01T00:00:00.000Z' }],
  });
});

test('CSV row error details are normalized and described', () => {
  const normalized = normalizeCsvErrorDetails({
    errors: [
      {
        row: 2,
        column: 'amountMinor',
        code: 'INVALID_AMOUNT',
        message: 'amountMinor must be a positive integer without decimals or separators',
      },
      { row: null, column: null, code: 'EMPTY_FILE', message: 'CSV file is empty' },
      { row: '4', column: '', code: 'DUPLICATE_ROW', message: '' },
      { row: 5, message: '   ' },
    ],
    truncated: true,
  });

  assert.equal(normalized.errors.length, 3);
  assert.deepEqual(normalized.errors[0], {
    row: 2,
    column: 'amountMinor',
    code: 'INVALID_AMOUNT',
    message: 'amountMinor must be a positive integer without decimals or separators',
  });
  assert.equal(normalized.errors[1].row, null);
  assert.equal(normalized.errors[2].row, 4);
  assert.equal(normalized.errors[2].column, null);
  assert.equal(normalized.errors[2].message, 'DUPLICATE_ROW');
  assert.equal(normalized.truncated, true);

  assert.deepEqual(normalizeCsvErrorDetails(null), {
    errors: [],
    truncated: false,
  });
  assert.equal(
    normalizeCsvErrorDetails([{ row: 3, column: 'currency', message: 'Bad currency' }])
      .errors.length,
    1
  );

  assert.equal(
    describeCsvRowError({
      row: 2,
      column: 'amountMinor',
      message: 'amountMinor must be a positive integer',
    }),
    'Row 2, column amountMinor: amountMinor must be a positive integer'
  );
  assert.equal(
    describeCsvRowError({ row: 3, message: 'Missing value' }),
    'Row 3: Missing value'
  );
  assert.equal(
    describeCsvRowError({ column: 'currency', message: 'Bad currency' }),
    'column currency: Bad currency'
  );
  assert.equal(
    describeCsvRowError({ row: null, code: 'EMPTY_FILE', message: '' }),
    'EMPTY_FILE'
  );
});

test('friendly error copy maps reconciliation and idempotency codes', () => {
  assert.match(
    reconciliationErrorMessage('SETTLEMENT_REPORT_DUPLICATE'),
    /already been imported/
  );
  assert.match(
    reconciliationErrorMessage('SETTLEMENT_PERIOD_INVALID'),
    /Period start must be before period end/
  );
  assert.match(
    reconciliationErrorMessage('RECONCILIATION_CSV_INVALID'),
    /row errors/
  );
  assert.match(
    reconciliationErrorMessage('RECONCILIATION_CSV_FILE_REQUIRED'),
    /Choose a CSV/
  );
  assert.match(
    reconciliationErrorMessage('IDEMPOTENCY_KEY_REUSED'),
    /different request body/
  );
  assert.match(
    reconciliationErrorMessage('IDEMPOTENCY_IN_PROGRESS'),
    /same key/
  );
  assert.match(
    reconciliationErrorMessage('IDEMPOTENCY_KEY_INVALID'),
    /8–128/
  );
  assert.match(
    reconciliationErrorMessage('SETTLEMENT_REPORT_NOT_FOUND'),
    /not found/
  );
  assert.equal(
    reconciliationErrorMessage('SOMETHING_ELSE', 'Friendly fallback'),
    'Friendly fallback'
  );
  assert.match(reconciliationErrorMessage('SOMETHING_ELSE'), /reconciliation/);
});

test('idempotency helpers validate the key pattern and retry state', () => {
  assert.equal(isValidIdempotencyKey('short'), false);
  assert.equal(isValidIdempotencyKey('has space'), false);
  assert.equal(isValidIdempotencyKey('a'.repeat(8)), true);
  assert.equal(isValidIdempotencyKey('a'.repeat(128)), true);
  assert.equal(isValidIdempotencyKey('a'.repeat(129)), false);
  assert.equal(isValidIdempotencyKey('abc.DEF_123:456-789'), true);

  const first = generateIdempotencyKey();
  const second = generateIdempotencyKey();
  assert.equal(isValidIdempotencyKey(first), true);
  assert.equal(isValidIdempotencyKey(second), true);
  assert.notEqual(first, second);

  assert.equal(shouldRetainIdempotencyKey({ status: 0 }), true);
  assert.equal(shouldRetainIdempotencyKey({ status: 503 }), true);
  assert.equal(shouldRetainIdempotencyKey({ status: 400 }), false);
  assert.equal(
    shouldRetainIdempotencyKey({ status: 409, errorCode: 'IDEMPOTENCY_KEY_REUSED' }),
    false
  );
  assert.equal(
    shouldRetainIdempotencyKey({ status: 409, errorCode: 'IDEMPOTENCY_IN_PROGRESS' }),
    true
  );
});

test('the CSV template includes the required header and sample row', () => {
  const [header, row] = RECONCILIATION_CSV_TEMPLATE.split('\n');

  assert.equal(
    header,
    'providerTransactionId,type,amountMinor,currency,status,occurredAt,feeMinor,reference'
  );
  assert.equal(row.split(',').length, header.split(',').length);
});
