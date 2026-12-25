import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ACCOUNTING_CREDIT_NOTE_STATUSES,
  ACCOUNTING_EXPORT_FILTER_CAPABILITIES,
  ACCOUNTING_EXPORT_FORMATS,
  ACCOUNTING_EXPORT_KINDS,
  ACCOUNTING_EXPORT_PAGE_SIZE,
  ACCOUNTING_EXPORT_STATUSES,
  ACCOUNTING_INVOICE_STATUSES,
  ACCOUNTING_LEDGER_ACCOUNTS,
  ACCOUNTING_LEDGER_TYPES,
  accountingExportDownloadUrl,
  accountingExportErrorMessage,
  accountingExportFilterEntries,
  accountingExportFilterFields,
  accountingExportFormatLabel,
  accountingExportKindLabel,
  accountingExportRequestedByLabel,
  accountingExportStatusLabel,
  accountingExportStatusTone,
  buildAccountingExportCreateBody,
  buildAccountingExportListQuery,
  formatAccountingExportDate,
  formatAccountingExportFileSize,
  isAccountingExportId,
  normalizeAccountingExportJob,
  normalizeAccountingExporter,
  validateAccountingExportListQuery,
  validateCreateAccountingExportInput,
} from '../../lib/accounting-exports.js';

const USER_ID = 'b'.repeat(24);
const EXPORT_ID = 'c'.repeat(24);

test('accounting export capability lists mirror the API exporters', () => {
  assert.deepEqual(ACCOUNTING_EXPORT_KINDS, [
    'accounting.ledger',
    'accounting.invoices',
    'accounting.credit-notes',
  ]);
  assert.deepEqual(ACCOUNTING_EXPORT_FORMATS, ['csv', 'jsonl']);
  assert.deepEqual(ACCOUNTING_EXPORT_STATUSES, [
    'queued',
    'processing',
    'completed',
    'failed',
    'expired',
  ]);
  assert.equal(ACCOUNTING_EXPORT_PAGE_SIZE, 25);
  assert.deepEqual(ACCOUNTING_LEDGER_TYPES, [
    'charge',
    'refund',
    'payout',
    'adjustment',
    'provider_fee',
    'promo_discount',
    'gift_card_issue',
    'gift_card_purchase',
    'gift_card_reversal',
    'gift_card_redeem',
    'gift_card_refund',
    'gift_card_void',
  ]);
  assert.deepEqual(ACCOUNTING_LEDGER_ACCOUNTS, [
    'platform_cash',
    'operator_payable',
    'customer_refund',
    'operator_payout',
    'gift_card_liability',
    'promo_discount',
  ]);
  assert.deepEqual(ACCOUNTING_INVOICE_STATUSES, [
    'issued',
    'partially_credited',
    'credited',
    'paid',
    'void',
  ]);
  assert.deepEqual(ACCOUNTING_CREDIT_NOTE_STATUSES, ['issued', 'void']);

  const fieldKeys = (kind) =>
    accountingExportFilterFields(kind).map((field) => field.key);

  assert.deepEqual(fieldKeys('accounting.ledger'), [
    'from',
    'to',
    'currency',
    'type',
    'account',
  ]);
  assert.deepEqual(fieldKeys('accounting.invoices'), [
    'from',
    'to',
    'currency',
    'status',
  ]);
  assert.deepEqual(fieldKeys('accounting.credit-notes'), [
    'from',
    'to',
    'currency',
    'status',
  ]);
  assert.deepEqual(fieldKeys('accounting.unknown'), []);

  assert.equal(
    ACCOUNTING_EXPORT_FILTER_CAPABILITIES['accounting.ledger'].kind,
    'accounting.ledger'
  );
  assert.deepEqual(
    ACCOUNTING_EXPORT_FILTER_CAPABILITIES['accounting.ledger'].fields.find(
      (field) => field.key === 'type'
    ).options.map((option) => option.value),
    ACCOUNTING_LEDGER_TYPES
  );
  assert.deepEqual(
    ACCOUNTING_EXPORT_FILTER_CAPABILITIES['accounting.invoices'].fields
      .find((field) => field.key === 'status')
      .options.map((option) => option.value),
    ACCOUNTING_INVOICE_STATUSES
  );
});

test('ledger filters accept every API value and reject unsupported ones', () => {
  for (const type of ACCOUNTING_LEDGER_TYPES) {
    const result = validateCreateAccountingExportInput({
      kind: 'accounting.ledger',
      filters: { type },
    });

    assert.equal(result.valid, true, `type ${type}`);
    assert.deepEqual(result.value.filters, { type });
  }

  for (const account of ACCOUNTING_LEDGER_ACCOUNTS) {
    const result = validateCreateAccountingExportInput({
      kind: 'accounting.ledger',
      filters: { account },
    });

    assert.equal(result.valid, true, `account ${account}`);
    assert.deepEqual(result.value.filters, { account });
  }

  const full = validateCreateAccountingExportInput({
    kind: 'accounting.ledger',
    format: 'jsonl',
    filters: {
      from: '2026-12-01',
      to: '2026-12-31',
      currency: 'ZiG',
      type: 'gift_card_redeem',
      account: 'gift_card_liability',
    },
  });

  assert.equal(full.valid, true);
  assert.deepEqual(full.value, {
    kind: 'accounting.ledger',
    format: 'jsonl',
    filters: {
      from: '2026-12-01T00:00:00.000Z',
      to: '2026-12-31T23:59:59.999Z',
      currency: 'ZiG',
      type: 'gift_card_redeem',
      account: 'gift_card_liability',
    },
  });

  const badCurrency = validateCreateAccountingExportInput({
    kind: 'accounting.ledger',
    filters: { currency: 'EUR' },
  });

  assert.equal(badCurrency.valid, false);
  assert.equal(badCurrency.errorCode, 'INVALID_EXPORT_FILTERS');
  assert.ok(badCurrency.errors.currency);

  const badType = validateCreateAccountingExportInput({
    kind: 'accounting.ledger',
    filters: { type: 'transfer' },
  });

  assert.equal(badType.valid, false);
  assert.ok(badType.errors.type);

  const badAccount = validateCreateAccountingExportInput({
    kind: 'accounting.ledger',
    filters: { account: 'cash' },
  });

  assert.equal(badAccount.valid, false);
  assert.ok(badAccount.errors.account);
});

test('invoice and credit-note filters only accept their own statuses', () => {
  for (const status of ACCOUNTING_INVOICE_STATUSES) {
    const result = validateCreateAccountingExportInput({
      kind: 'accounting.invoices',
      filters: { status, currency: 'USD' },
    });

    assert.equal(result.valid, true, `invoice status ${status}`);
    assert.deepEqual(result.value.filters, { status, currency: 'USD' });
  }

  for (const status of ACCOUNTING_CREDIT_NOTE_STATUSES) {
    const result = validateCreateAccountingExportInput({
      kind: 'accounting.credit-notes',
      filters: { status },
    });

    assert.equal(result.valid, true, `credit note status ${status}`);
    assert.deepEqual(result.value.filters, { status });
  }

  const badInvoice = validateCreateAccountingExportInput({
    kind: 'accounting.invoices',
    filters: { status: 'issued_or_void' },
  });

  assert.equal(badInvoice.valid, false);
  assert.ok(badInvoice.errors.status);

  const badCreditNote = validateCreateAccountingExportInput({
    kind: 'accounting.credit-notes',
    filters: { status: 'paid' },
  });

  assert.equal(badCreditNote.valid, false);
  assert.ok(badCreditNote.errors.status);

  // Filters that belong to another kind are dropped instead of forwarded.
  const dropped = validateCreateAccountingExportInput({
    kind: 'accounting.credit-notes',
    filters: {
      status: 'issued',
      type: 'charge',
      account: 'platform_cash',
      unknown: 'value',
    },
  });

  assert.equal(dropped.valid, true);
  assert.deepEqual(dropped.value.filters, { status: 'issued' });

  const droppedForInvoices = validateCreateAccountingExportInput({
    kind: 'accounting.invoices',
    filters: { type: 'charge', account: 'platform_cash' },
  });

  assert.equal(droppedForInvoices.valid, true);
  assert.deepEqual(droppedForInvoices.value.filters, {});
});

test('date bounds expand to inclusive ISO days and reject invalid ranges', () => {
  const dates = validateCreateAccountingExportInput({
    kind: 'accounting.invoices',
    filters: {
      from: '2026-12-01T10:30:00+02:00',
      to: '2026-12-01T09:00:00.000Z',
    },
  });

  assert.equal(dates.valid, true);
  assert.equal(dates.value.filters.from, '2026-12-01T08:30:00.000Z');
  assert.equal(dates.value.filters.to, '2026-12-01T09:00:00.000Z');

  const sameDay = validateCreateAccountingExportInput({
    kind: 'accounting.invoices',
    filters: { from: '2026-12-01', to: '2026-12-01' },
  });

  assert.equal(sameDay.valid, true);
  assert.equal(sameDay.value.filters.from, '2026-12-01T00:00:00.000Z');
  assert.equal(sameDay.value.filters.to, '2026-12-01T23:59:59.999Z');

  for (const field of ['from', 'to']) {
    for (const value of [
      '2026-02-30',
      '2026-13-01',
      'not-a-date',
      '2026-12-01T10:00:00',
    ]) {
      const result = validateCreateAccountingExportInput({
        kind: 'accounting.invoices',
        filters: { [field]: value },
      });

      assert.equal(result.valid, false, `${field}=${value}`);
      assert.equal(result.errorCode, 'INVALID_EXPORT_FILTERS');
      assert.ok(result.errors[field], `${field}=${value}`);
    }
  }

  const reversed = validateCreateAccountingExportInput({
    kind: 'accounting.invoices',
    filters: { from: '2026-12-10', to: '2026-12-09' },
  });

  assert.equal(reversed.valid, false);
  assert.equal(reversed.errorCode, 'INVALID_EXPORT_FILTERS');
  assert.equal(reversed.errors.to, 'The end date must be on or after the start date');
  assert.equal(reversed.value.filters.from, '2026-12-10T00:00:00.000Z');
  assert.equal('to' in reversed.value.filters, false);
});

test('create validation enforces accounting kinds, formats and defaults', () => {
  const missingKind = validateCreateAccountingExportInput({});

  assert.equal(missingKind.valid, false);
  assert.equal(missingKind.errorCode, 'VALIDATION_ERROR');
  assert.ok(missingKind.errors.kind);

  const defaulted = validateCreateAccountingExportInput({
    kind: 'accounting.ledger',
    filters: { currency: '', type: '  ', account: null, from: undefined },
  });

  assert.equal(defaulted.valid, true);
  assert.equal(defaulted.errorCode, null);
  assert.deepEqual(defaulted.value, {
    kind: 'accounting.ledger',
    format: 'csv',
    filters: {},
  });

  const nonAccounting = validateCreateAccountingExportInput({
    kind: 'reconciliation.runs',
  });

  assert.equal(nonAccounting.valid, false);
  assert.equal(nonAccounting.errorCode, 'ACCOUNTING_EXPORT_KIND_INVALID');
  assert.ok(nonAccounting.errors.kind);

  const unknownAccounting = validateCreateAccountingExportInput({
    kind: 'accounting.payouts',
  });

  assert.equal(unknownAccounting.valid, false);
  assert.equal(unknownAccounting.errorCode, 'UNKNOWN_EXPORT_KIND');
  assert.ok(unknownAccounting.errors.kind);

  const badFormat = validateCreateAccountingExportInput({
    kind: 'accounting.ledger',
    format: 'xlsx',
  });

  assert.equal(badFormat.valid, false);
  assert.equal(badFormat.errorCode, 'UNSUPPORTED_EXPORT_FORMAT');
  assert.ok(badFormat.errors.format);

  const arrayFilters = validateCreateAccountingExportInput({
    kind: 'accounting.ledger',
    filters: ['USD'],
  });

  assert.equal(arrayFilters.valid, false);
  assert.equal(arrayFilters.errorCode, 'INVALID_EXPORT_FILTERS');
  assert.ok(arrayFilters.errors.filters);
});

test('create request payloads only contain the API fields and non-empty filters', () => {
  const validation = validateCreateAccountingExportInput({
    kind: 'accounting.ledger',
    format: 'csv',
    filters: {
      from: '2026-12-01',
      to: '',
      currency: 'USD',
      type: 'charge',
      account: '   ',
    },
  });

  const body = buildAccountingExportCreateBody(validation.value);

  assert.deepEqual(body, {
    kind: 'accounting.ledger',
    format: 'csv',
    filters: {
      from: '2026-12-01T00:00:00.000Z',
      currency: 'USD',
      type: 'charge',
    },
  });

  assert.deepEqual(
    buildAccountingExportCreateBody({
      kind: ' accounting.invoices ',
      format: '',
      filters: { status: 'paid', currency: '', account: null },
    }),
    {
      kind: 'accounting.invoices',
      format: 'csv',
      filters: { status: 'paid' },
    }
  );

  assert.deepEqual(buildAccountingExportCreateBody(), {
    kind: '',
    format: 'csv',
    filters: {},
  });
});

test('list query validation applies defaults and builds the API query string', () => {
  const defaults = validateAccountingExportListQuery({});

  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    page: 1,
    limit: ACCOUNTING_EXPORT_PAGE_SIZE,
  });

  const filtered = validateAccountingExportListQuery({
    status: 'completed',
    kind: 'accounting.ledger',
    requestedBy: ` ${USER_ID} `,
    page: '3',
    limit: '50',
  });

  assert.equal(filtered.valid, true);
  assert.deepEqual(filtered.value, {
    status: 'completed',
    kind: 'accounting.ledger',
    requestedBy: USER_ID,
    page: 3,
    limit: 50,
  });

  const params = new URLSearchParams(
    buildAccountingExportListQuery(filtered.value)
  );

  assert.equal(params.get('status'), 'completed');
  assert.equal(params.get('kind'), 'accounting.ledger');
  assert.equal(params.get('requestedBy'), USER_ID);
  assert.equal(params.get('page'), '3');
  assert.equal(params.get('limit'), '50');

  const defaultParams = new URLSearchParams(
    buildAccountingExportListQuery(defaults.value)
  );

  assert.equal(defaultParams.get('page'), '1');
  assert.equal(defaultParams.get('limit'), String(ACCOUNTING_EXPORT_PAGE_SIZE));
  assert.equal(defaultParams.has('status'), false);
  assert.equal(defaultParams.has('kind'), false);
  assert.equal(defaultParams.has('requestedBy'), false);

  for (const input of [
    { status: 'running' },
    { kind: 'audit.logs' },
    { kind: 'accounting.unknown' },
    { requestedBy: 'nope' },
    { page: '0' },
    { page: 'abc' },
    { limit: '0' },
    { limit: '101' },
  ]) {
    const result = validateAccountingExportListQuery(input);

    assert.equal(result.valid, false, JSON.stringify(input));
    assert.ok(Object.keys(result.errors).length > 0, JSON.stringify(input));
  }

  assert.equal(isAccountingExportId(EXPORT_ID), true);
  assert.equal(isAccountingExportId(USER_ID), true);
  assert.equal(isAccountingExportId('not-an-id'), false);
  assert.equal(isAccountingExportId('g'.repeat(24)), false);
  assert.equal(isAccountingExportId('a'.repeat(23)), false);
  assert.equal(isAccountingExportId(null), false);
});

test('normalizeAccountingExportJob accepts serialized and raw mongoose jobs', () => {
  const raw = {
    _id: EXPORT_ID,
    kind: 'accounting.ledger',
    format: 'jsonl',
    filters: { currency: 'USD', from: '2026-12-01T00:00:00.000Z' },
    requestedBy: {
      _id: USER_ID,
      username: 'jane',
      email: 'jane@example.com',
      role: 'admin',
    },
    status: 'completed',
    rowCount: '42',
    fileName: 'accounting.ledger-abc.jsonl',
    contentType: 'application/x-ndjson; charset=utf-8',
    fileSize: '2048',
    checksum: 'a'.repeat(64),
    error: null,
    requestId: 'req-1',
    startedAt: '2026-12-01T00:01:00.000Z',
    finishedAt: new Date('2026-12-01T00:02:00.000Z'),
    expiresAt: '2027-01-01T00:00:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:03:00.000Z',
  };
  const job = normalizeAccountingExportJob(raw);

  assert.equal(job.id, EXPORT_ID);
  assert.equal(job.kind, 'accounting.ledger');
  assert.equal(job.format, 'jsonl');
  assert.deepEqual(job.filters, {
    currency: 'USD',
    from: '2026-12-01T00:00:00.000Z',
  });
  assert.deepEqual(job.requestedBy, {
    id: USER_ID,
    username: 'jane',
    email: 'jane@example.com',
    role: 'admin',
  });
  assert.equal(job.status, 'completed');
  assert.equal(job.rowCount, 42);
  assert.equal(job.fileSize, 2048);
  assert.equal(job.fileName, 'accounting.ledger-abc.jsonl');
  assert.equal(job.contentType, 'application/x-ndjson; charset=utf-8');
  assert.equal(job.checksum, 'a'.repeat(64));
  assert.equal(job.error, null);
  assert.equal(job.requestId, 'req-1');
  assert.equal(job.startedAt, '2026-12-01T00:01:00.000Z');
  assert.equal(job.finishedAt, '2026-12-01T00:02:00.000Z');
  assert.equal(job.expiresAt, '2027-01-01T00:00:00.000Z');
  assert.equal(job.createdAt, '2026-12-01T00:00:00.000Z');
  assert.equal(job.updatedAt, '2026-12-01T00:03:00.000Z');

  const minimal = normalizeAccountingExportJob({
    id: 'd'.repeat(24),
    kind: 'accounting.credit-notes',
    requestedBy: USER_ID,
  });

  assert.equal(minimal.id, 'd'.repeat(24));
  assert.equal(minimal.format, 'csv');
  assert.deepEqual(minimal.filters, {});
  assert.deepEqual(minimal.requestedBy, {
    id: USER_ID,
    username: null,
    email: null,
    role: null,
  });
  assert.equal(minimal.status, 'queued');
  assert.equal(minimal.rowCount, 0);
  assert.equal(minimal.fileName, null);
  assert.equal(minimal.contentType, null);
  assert.equal(minimal.fileSize, 0);
  assert.equal(minimal.checksum, null);
  assert.equal(minimal.error, null);
  assert.equal(minimal.startedAt, null);
  assert.equal(minimal.finishedAt, null);
  assert.equal(minimal.expiresAt, null);
  assert.equal(minimal.createdAt, null);
  assert.equal(minimal.updatedAt, null);

  const empty = normalizeAccountingExportJob(null);

  assert.equal(empty.id, '');
  assert.equal(empty.kind, '');
  assert.equal(empty.status, 'queued');
  assert.equal(empty.rowCount, 0);

  // A raw Mongoose job exposes `_id`; the normalized job always has `id`.
  assert.equal('_id' in job, false);
});

test('normalizeAccountingExporter keeps only supported formats and labels', () => {
  const exporter = normalizeAccountingExporter({
    kind: 'accounting.ledger',
    permission: 'accounting.export',
    readPermission: 'accounting.read',
    formats: ['csv', 'jsonl', 'xlsx'],
    description: 'Immutable ledger entries',
    schemaVersion: 2,
    internal: 'ignored',
  });

  assert.deepEqual(exporter, {
    kind: 'accounting.ledger',
    permission: 'accounting.export',
    readPermission: 'accounting.read',
    formats: ['csv', 'jsonl'],
    description: 'Immutable ledger entries',
    schemaVersion: 2,
  });

  const minimal = normalizeAccountingExporter({ kind: 'accounting.invoices' });

  assert.equal(minimal.permission, null);
  assert.deepEqual(minimal.formats, []);
  assert.equal(minimal.description, '');
  assert.equal(minimal.schemaVersion, 1);
});

test('kind, format, status labels and file size helpers stay consistent', () => {
  assert.equal(
    accountingExportKindLabel('accounting.ledger'),
    'Ledger entries'
  );
  assert.equal(
    accountingExportKindLabel('accounting.invoices'),
    'Invoices'
  );
  assert.equal(
    accountingExportKindLabel('accounting.credit-notes'),
    'Credit notes'
  );
  assert.equal(accountingExportKindLabel('accounting.future'), 'accounting.future');
  assert.equal(accountingExportKindLabel(''), 'Accounting export');

  assert.equal(accountingExportFormatLabel('csv'), 'CSV');
  assert.equal(accountingExportFormatLabel('jsonl'), 'JSON Lines');
  assert.equal(accountingExportFormatLabel('parquet'), 'PARQUET');
  assert.equal(accountingExportFormatLabel(''), 'Export');

  assert.equal(accountingExportStatusLabel('queued'), 'Queued');
  assert.equal(accountingExportStatusLabel('processing'), 'Processing');
  assert.equal(accountingExportStatusLabel('completed'), 'Completed');
  assert.equal(accountingExportStatusLabel('failed'), 'Failed');
  assert.equal(accountingExportStatusLabel('expired'), 'Expired');
  assert.equal(accountingExportStatusLabel('cancelled'), 'cancelled');
  assert.equal(accountingExportStatusLabel(''), 'Export');

  assert.equal(accountingExportStatusTone('queued'), 'neutral');
  assert.equal(accountingExportStatusTone('processing'), 'warning');
  assert.equal(accountingExportStatusTone('completed'), 'positive');
  assert.equal(accountingExportStatusTone('failed'), 'danger');
  assert.equal(accountingExportStatusTone('expired'), 'neutral');
  assert.equal(accountingExportStatusTone('cancelled'), 'neutral');

  assert.equal(formatAccountingExportFileSize(0), '0 B');
  assert.equal(formatAccountingExportFileSize(512), '512 B');
  assert.equal(formatAccountingExportFileSize(1024), '1 KB');
  assert.equal(formatAccountingExportFileSize(1536), '1.5 KB');
  assert.equal(formatAccountingExportFileSize(15 * 1024), '15 KB');
  assert.equal(formatAccountingExportFileSize(1048576), '1 MB');
  assert.equal(formatAccountingExportFileSize(-1), '');
  assert.equal(formatAccountingExportFileSize(undefined), '');
  assert.equal(formatAccountingExportFileSize('nope'), '');

  assert.equal(formatAccountingExportDate(null), '');
  assert.equal(formatAccountingExportDate('not-a-date'), '');

  const formatted = formatAccountingExportDate('2026-12-01T00:00:00.000Z');

  assert.equal(typeof formatted, 'string');
  assert.ok(formatted.length > 0);
  assert.ok(formatted.includes('2026'));

  assert.equal(
    accountingExportDownloadUrl(EXPORT_ID),
    `/api/admin/accounting/exports/${EXPORT_ID}/download`
  );
});

test('requester, filter labels and error copy drive consistent UI text', () => {
  assert.equal(
    accountingExportRequestedByLabel({
      requestedBy: { id: USER_ID, username: 'jane', email: 'jane@example.com' },
    }),
    'jane'
  );
  assert.equal(
    accountingExportRequestedByLabel({
      requestedBy: { id: USER_ID, email: 'jane@example.com' },
    }),
    'jane@example.com'
  );
  assert.equal(
    accountingExportRequestedByLabel({
      requestedBy: { id: 'abcdef0123456789abcdef01' },
    }),
    'User ABCDEF01'
  );
  assert.equal(
    accountingExportRequestedByLabel({ requestedBy: { role: 'admin' } }),
    'admin'
  );
  assert.equal(accountingExportRequestedByLabel({}), 'Unknown requester');

  const ledgerEntries = accountingExportFilterEntries('accounting.ledger', {
    from: '2026-12-01T00:00:00.000Z',
    currency: 'USD',
    type: 'charge',
    account: 'platform_cash',
  });

  assert.deepEqual(
    ledgerEntries.map((entry) => entry.key),
    ['from', 'currency', 'type', 'account']
  );
  assert.equal(ledgerEntries[1].label, 'Currency');
  assert.equal(ledgerEntries[1].value, 'USD');
  assert.equal(ledgerEntries[2].value, 'Charge');
  assert.equal(ledgerEntries[3].value, 'Platform cash');
  assert.equal(ledgerEntries[0].label, 'From date');
  assert.ok(ledgerEntries[0].value.includes('2026'));

  const invoiceEntries = accountingExportFilterEntries('accounting.invoices', {
    status: 'partially_credited',
    unknown: 'kept',
  });

  assert.equal(invoiceEntries[0].value, 'Partially credited');
  assert.deepEqual(invoiceEntries[1], {
    key: 'unknown',
    label: 'unknown',
    value: 'kept',
  });
  assert.deepEqual(accountingExportFilterEntries('accounting.ledger', {}), []);
  assert.deepEqual(accountingExportFilterEntries('accounting.ledger', null), []);

  for (const code of [
    'ACCOUNTING_EXPORT_KIND_INVALID',
    'UNKNOWN_EXPORT_KIND',
    'UNSUPPORTED_EXPORT_FORMAT',
    'INVALID_EXPORT_FILTERS',
    'EXPORT_NOT_FOUND',
    'ACCOUNTING_EXPORT_NOT_FOUND',
    'PERMISSION_DENIED',
    'VALIDATION_ERROR',
    'IDEMPOTENCY_KEY_REUSED',
    'IDEMPOTENCY_IN_PROGRESS',
    'IDEMPOTENCY_KEY_INVALID',
    'EXPORT_NOT_READY',
    'EXPORT_EXPIRED',
    'EXPORT_FILE_MISSING',
  ]) {
    const message = accountingExportErrorMessage(code);

    assert.equal(typeof message, 'string');
    assert.ok(message.length > 0, code);
    assert.notEqual(message, code, code);
  }

  assert.match(accountingExportErrorMessage('EXPORT_EXPIRED'), /expired/i);
  assert.match(
    accountingExportErrorMessage('EXPORT_NOT_READY'),
    /not ready|completed/i
  );
  assert.equal(
    accountingExportErrorMessage('NOT_A_REAL_CODE', 'Fallback copy'),
    'Fallback copy'
  );
  assert.equal(
    accountingExportErrorMessage('NOT_A_REAL_CODE'),
    'We could not complete that accounting export request. Please try again.'
  );
});
