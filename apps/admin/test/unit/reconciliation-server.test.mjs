import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AdminBffError,
  sendAdminError,
} from '../../lib/admin-bff.js';
import { AdminClientError, adminRequest } from '../../lib/admin-client.js';
import {
  buildReconciliationCsvFormData,
  getAdminReconciliationException,
  getAdminReconciliationReport,
  getAdminReconciliationRun,
  importAdminReconciliationCsv,
  importAdminReconciliationReport,
  listAdminReconciliationExceptions,
  listAdminReconciliationReports,
  listAdminReconciliationRuns,
  readAdminReconciliationCsvMultipart,
  resolveAdminReconciliationException,
  resolveReconciliationIdempotencyKey,
  runAdminReconciliation,
} from '../../lib/reconciliation-server.js';
import {
  RECONCILIATION_CSV_MAX_BYTES,
  RECONCILIATION_CSV_TEMPLATE,
} from '../../lib/reconciliation.js';

const REPORT_ID = 'a'.repeat(24);
const OTHER_REPORT_ID = 'f'.repeat(24);
const RUN_ID = 'b'.repeat(24);
const EXCEPTION_ID = 'c'.repeat(24);
const USER_ID = 'd'.repeat(24);
const PAYMENT_ID = 'e'.repeat(24);
const KEY = 'client-key-12345';
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const RAW_REPORT = {
  _id: REPORT_ID,
  reportKey: 'stripe:2026-01-01:2026-02-01:abc',
  provider: 'stripe',
  periodStart: '2026-01-01T00:00:00.000Z',
  periodEnd: '2026-02-01T00:00:00.000Z',
  source: 'csv-upload',
  rowCount: 2,
  checksum: 'abc',
  fileSha256: null,
  status: 'processed',
  importedBy: { _id: USER_ID, username: 'jane', email: 'jane@example.com' },
  importedAt: '2026-02-02T10:00:00.000Z',
  metadata: { sourceFormat: 'csv' },
  __v: 0,
};

const RAW_RUN = {
  _id: RUN_ID,
  report: {
    _id: REPORT_ID,
    provider: 'stripe',
    periodStart: '2026-01-01T00:00:00.000Z',
    periodEnd: '2026-02-01T00:00:00.000Z',
    rowCount: 2,
  },
  provider: 'stripe',
  periodStart: '2026-01-01T00:00:00.000Z',
  periodEnd: '2026-02-01T00:00:00.000Z',
  status: 'completed',
  rowCount: 2,
  matchedCount: 1,
  exceptionCount: 1,
  totals: [
    { currency: 'USD', providerMinor: 12500, localMinor: 12000, differenceMinor: 500 },
  ],
  startedBy: { _id: USER_ID, username: 'jane', email: 'jane@example.com' },
  completedAt: '2026-02-02T10:05:00.000Z',
  error: null,
  metadata: {},
  __v: 0,
};

const RAW_EXCEPTION = {
  _id: EXCEPTION_ID,
  run: RUN_ID,
  report: REPORT_ID,
  provider: 'stripe',
  type: 'payment',
  code: 'amount_mismatch',
  providerTransactionId: 'ch_1',
  payment: {
    _id: PAYMENT_ID,
    providerPaymentId: 'ch_1',
    amountMinor: 12000,
    currency: 'USD',
  },
  refund: null,
  payout: null,
  amountMinor: 12500,
  currency: 'USD',
  expectedAmountMinor: 12500,
  actualAmountMinor: 12000,
  description: 'Provider amount 12500 differs from local amount 12000',
  status: 'open',
  resolution: null,
  resolvedBy: null,
  resolvedAt: null,
  metadata: {},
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

function isAdminBffError({ status, errorCode }) {
  return (error) => {
    assert.ok(error instanceof AdminBffError);
    assert.equal(error.status, status);
    if (errorCode) assert.equal(error.errorCode, errorCode);
    return true;
  };
}

function createRes() {
  return {
    statusCode: 200,
    body: null,
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('listAdminReconciliationReports validates filters, maps pagination and normalizes reports', async () => {
  const session = createSession(() =>
    envelope({
      reports: {
        results: [RAW_REPORT],
        page: '2',
        limit: '10',
        totalPages: '3',
        totalResults: '21',
      },
    })
  );

  const result = await listAdminReconciliationReports(session, {
    provider: ' stripe ',
    status: 'processed',
    page: '2',
    limit: '10',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/admin/reconciliation/reports');
  assert.equal(url.searchParams.get('provider'), 'stripe');
  assert.equal(url.searchParams.get('status'), 'processed');
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');
  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);
  assert.equal(result.reports.length, 1);
  assert.equal(result.reports[0].id, REPORT_ID);
  assert.equal(result.reports[0].importedBy.username, 'jane');
  assert.equal(result.reports[0].importedBy.email, 'jane@example.com');
  assert.equal(result.reports[0].rowCount, 2);
  assert.equal(result.reports[0].status, 'processed');
  assert.equal(result.reports[0].createdAt, null);

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => listAdminReconciliationReports(invalid, { provider: 'paypal' }),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.match(error.errors.provider, /Stripe or Paynow/);
      return true;
    }
  );
  assert.equal(invalid.calls.length, 0);

  const unexpected = createSession(() => ({ ok: true, data: { status: 'success' } }));
  await assert.rejects(
    () => listAdminReconciliationReports(unexpected, {}),
    isAdminBffError({ status: 502 })
  );
});

test('getAdminReconciliationReport validates the report id and unwraps the detail envelope', async () => {
  const session = createSession(() => envelope({ report: RAW_REPORT }));

  const report = await getAdminReconciliationReport(session, ` ${REPORT_ID} `);
  assert.equal(session.calls[0].path, `/v1/admin/reconciliation/reports/${REPORT_ID}`);
  assert.equal(report.id, REPORT_ID);
  assert.equal(report.importedBy.id, USER_ID);

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => getAdminReconciliationReport(invalid, 'not-an-id'),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.reportId);
      return true;
    }
  );
  await assert.rejects(
    () => getAdminReconciliationReport(invalid, undefined),
    isAdminBffError({ status: 400, errorCode: 'VALIDATION_ERROR' })
  );
  assert.equal(invalid.calls.length, 0);

  const empty = createSession(() => envelope({ report: { status: 'imported' } }));
  await assert.rejects(
    () => getAdminReconciliationReport(empty, REPORT_ID),
    isAdminBffError({ status: 502 })
  );
});

test('importAdminReconciliationReport validates the payload, forwards the key and normalizes the report', async () => {
  const session = createSession(() => envelope({ report: RAW_REPORT }));
  const input = {
    provider: 'stripe',
    periodStart: '2026-01-01T00:00:00.000Z',
    periodEnd: '2026-02-01T00:00:00.000Z',
    source: '  export  ',
    entries: [
      {
        providerTransactionId: ' ch_1 ',
        type: 'payment',
        amountMinor: '12500',
        currency: 'USD',
        status: 'settled',
        occurredAt: '2026-01-15T12:00:00Z',
      },
    ],
    metadata: { batch: 1 },
  };

  const report = await importAdminReconciliationReport(session, input, KEY);
  const call = session.calls[0];

  assert.equal(call.path, '/v1/admin/reconciliation/imports');
  assert.equal(call.options.method, 'POST');
  assert.equal(call.options.headers['Idempotency-Key'], KEY);
  assert.equal(call.options.body.provider, 'stripe');
  assert.equal(call.options.body.source, 'export');
  assert.equal(call.options.body.entries[0].providerTransactionId, 'ch_1');
  assert.equal(call.options.body.entries[0].amountMinor, 12500);
  assert.equal(call.options.body.entries[0].feeMinor, 0);
  assert.equal(call.options.body.entries[0].reference, null);
  assert.equal(call.options.body.entries[0].occurredAt, '2026-01-15T12:00:00.000Z');
  assert.deepEqual(call.options.body.metadata, { batch: 1 });
  assert.equal(report.id, REPORT_ID);
  assert.equal(report.reportKey, 'stripe:2026-01-01:2026-02-01:abc');

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => importAdminReconciliationReport(invalid, { provider: 'stripe' }, KEY),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.periodStart);
      assert.ok(error.errors.entries);
      return true;
    }
  );
  assert.equal(invalid.calls.length, 0);
});

test('resolveReconciliationIdempotencyKey generates on omission and rejects malformed keys', () => {
  const generated = resolveReconciliationIdempotencyKey(undefined);
  assert.match(generated, UUID_PATTERN);
  assert.match(resolveReconciliationIdempotencyKey(''), UUID_PATTERN);
  assert.match(resolveReconciliationIdempotencyKey('   '), UUID_PATTERN);
  assert.match(resolveReconciliationIdempotencyKey(null), UUID_PATTERN);

  assert.equal(resolveReconciliationIdempotencyKey(`  ${KEY}  `), KEY);
  assert.equal(resolveReconciliationIdempotencyKey([KEY]), KEY);

  for (const bad of ['short', 'has space', 'a'.repeat(129), 123]) {
    assert.throws(
      () => resolveReconciliationIdempotencyKey(bad),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'IDEMPOTENCY_KEY_INVALID');
        return true;
      }
    );
  }

  const session = createSession(() => envelope({ report: RAW_REPORT }));
  return importAdminReconciliationReport(
    session,
    {
      provider: 'stripe',
      periodStart: '2026-01-01T00:00:00.000Z',
      periodEnd: '2026-02-01T00:00:00.000Z',
      entries: [
        {
          providerTransactionId: 'ch_1',
          type: 'payment',
          amountMinor: 100,
          currency: 'USD',
          status: 'settled',
          occurredAt: '2026-01-15T12:00:00.000Z',
        },
      ],
    },
    undefined
  ).then(() => {
    assert.match(session.calls[0].options.headers['Idempotency-Key'], UUID_PATTERN);
  });
});

test('buildReconciliationCsvFormData whitelists fields, validates metadata and builds multipart', async () => {
  const source = new FormData();

  source.append(
    'file',
    new File([RECONCILIATION_CSV_TEMPLATE], 'settlement.csv', { type: 'text/csv' })
  );
  source.append('provider', 'paynow');
  source.append('periodStart', '2026-03-01T00:00:00.000Z');
  source.append('periodEnd', '2026-04-01T00:00:00.000Z');
  source.append('source', '  paynow-export  ');
  source.append('ignored', 'must not be forwarded');

  const formData = buildReconciliationCsvFormData(source);
  const file = formData.get('file');

  assert.equal(formData.get('provider'), 'paynow');
  assert.equal(formData.get('periodStart'), '2026-03-01T00:00:00.000Z');
  assert.equal(formData.get('periodEnd'), '2026-04-01T00:00:00.000Z');
  assert.equal(formData.get('source'), 'paynow-export');
  assert.equal(formData.get('ignored'), null);
  assert.equal(file.name, 'settlement.csv');
  assert.equal(file.type, 'text/csv');
  assert.equal(await file.text(), RECONCILIATION_CSV_TEMPLATE);

  const withoutSource = new FormData();
  withoutSource.append('file', new File(['a,b'], 'x.csv', { type: 'text/csv' }));
  withoutSource.append('provider', 'stripe');
  withoutSource.append('periodStart', '2026-03-01T00:00:00.000Z');
  withoutSource.append('periodEnd', '2026-04-01T00:00:00.000Z');
  withoutSource.append('source', '   ');
  const built = buildReconciliationCsvFormData(withoutSource);
  assert.equal(built.get('source'), null);

  const missingFile = new FormData();
  missingFile.append('provider', 'stripe');
  missingFile.append('periodStart', '2026-03-01T00:00:00.000Z');
  missingFile.append('periodEnd', '2026-04-01T00:00:00.000Z');

  assert.throws(
    () => buildReconciliationCsvFormData(missingFile),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'RECONCILIATION_CSV_FILE_REQUIRED');
      return true;
    }
  );

  const invalidMetadata = new FormData();
  invalidMetadata.append('file', new File(['a,b'], 'x.csv', { type: 'text/csv' }));
  invalidMetadata.append('provider', 'paypal');

  assert.throws(
    () => buildReconciliationCsvFormData(invalidMetadata),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.provider);
      assert.ok(error.errors.periodStart);
      assert.ok(error.errors.periodEnd);
      return true;
    }
  );

  const tooLarge = {
    name: 'huge.csv',
    size: RECONCILIATION_CSV_MAX_BYTES + 1,
    async arrayBuffer() {
      return new ArrayBuffer(0);
    },
  };
  const oversizedSource = {
    get(field) {
      return field === 'file' ? tooLarge : null;
    },
    getAll() {
      return [tooLarge];
    },
  };

  assert.throws(
    () => buildReconciliationCsvFormData(oversizedSource),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 413);
      assert.equal(error.errorCode, 'RECONCILIATION_CSV_TOO_LARGE');
      return true;
    }
  );
});

test('readAdminReconciliationCsvMultipart reads and validates a multipart request', async () => {
  const source = new FormData();
  source.append(
    'file',
    new File([RECONCILIATION_CSV_TEMPLATE], 'settlement.csv', { type: 'text/csv' })
  );
  source.append('provider', 'stripe');
  source.append('periodStart', '2026-03-01T00:00:00.000Z');
  source.append('periodEnd', '2026-04-01T00:00:00.000Z');

  const request = new Request(
    'http://localhost/api/admin/reconciliation/imports/csv',
    { method: 'POST', body: source }
  );
  const buffer = Buffer.from(await request.arrayBuffer());
  const req = {
    headers: {
      'content-type': request.headers.get('content-type'),
      'content-length': String(buffer.length),
    },
    async *[Symbol.asyncIterator]() {
      yield buffer;
    },
  };

  const formData = await readAdminReconciliationCsvMultipart(req);

  assert.equal(formData.get('provider'), 'stripe');
  assert.equal(formData.get('file').name, 'settlement.csv');
  assert.equal(await formData.get('file').text(), RECONCILIATION_CSV_TEMPLATE);

  await assert.rejects(
    () => readAdminReconciliationCsvMultipart({ headers: {} }),
    (error) => error instanceof Error && error.status === 415
  );
});

test('importAdminReconciliationCsv posts multipart with a key and keeps CSV details on failure', async () => {
  const source = new FormData();
  source.append('file', new File(['a,b'], 'settlement.csv', { type: 'text/csv' }));
  source.append('provider', 'stripe');
  source.append('periodStart', '2026-03-01T00:00:00.000Z');
  source.append('periodEnd', '2026-04-01T00:00:00.000Z');
  const formData = buildReconciliationCsvFormData(source);

  const session = createSession(() => envelope({ report: RAW_REPORT }));
  const report = await importAdminReconciliationCsv(session, formData, KEY);
  const call = session.calls[0];

  assert.equal(call.path, '/v1/admin/reconciliation/imports/csv');
  assert.equal(call.options.method, 'POST');
  assert.equal(call.options.body, formData);
  assert.equal(call.options.headers['Idempotency-Key'], KEY);
  assert.equal(report.id, REPORT_ID);

  const details = {
    errors: [
      {
        row: 2,
        column: 'amountMinor',
        code: 'INVALID_AMOUNT',
        message: 'amountMinor must be a positive integer without decimals or separators',
      },
    ],
    truncated: true,
  };
  const apiError = Object.assign(
    new Error('Reconciliation CSV has 1 validation error(s)'),
    {
      status: 400,
      errorCode: 'RECONCILIATION_CSV_INVALID',
      details,
    }
  );
  const failing = createSession(() => {
    throw apiError;
  });

  await assert.rejects(
    () => importAdminReconciliationCsv(failing, formData, KEY),
    (error) => {
      assert.equal(error, apiError);
      assert.deepEqual(error.details, details);
      return true;
    }
  );

  const generatedSession = createSession(() => envelope({ report: RAW_REPORT }));
  await importAdminReconciliationCsv(generatedSession, formData, undefined);
  assert.match(
    generatedSession.calls[0].options.headers['Idempotency-Key'],
    UUID_PATTERN
  );
});

test('runAdminReconciliation validates its payload, forwards the key and normalizes the run', async () => {
  const session = createSession(() => envelope({ run: RAW_RUN }));
  const run = await runAdminReconciliation(
    session,
    { reportId: ` ${REPORT_ID} `, includeUnreportedLocal: false },
    KEY
  );
  const call = session.calls[0];

  assert.equal(call.path, '/v1/admin/reconciliation/runs');
  assert.equal(call.options.method, 'POST');
  assert.equal(call.options.headers['Idempotency-Key'], KEY);
  assert.deepEqual(call.options.body, {
    reportId: REPORT_ID,
    includeUnreportedLocal: false,
  });
  assert.equal(run.id, RUN_ID);
  assert.equal(run.reportId, REPORT_ID);
  assert.equal(run.report.id, REPORT_ID);
  assert.equal(run.provider, 'stripe');
  assert.equal(run.status, 'completed');
  assert.equal(run.rowCount, 2);
  assert.equal(run.matchedCount, 1);
  assert.equal(run.exceptionCount, 1);
  assert.equal(run.totals[0].differenceMinor, 500);
  assert.equal(run.startedBy.username, 'jane');
  assert.equal(run.completedAt, '2026-02-02T10:05:00.000Z');

  const defaulted = createSession(() => envelope({ run: RAW_RUN }));
  await runAdminReconciliation(defaulted, { reportId: REPORT_ID }, KEY);
  assert.equal(defaulted.calls[0].options.body.includeUnreportedLocal, true);

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => runAdminReconciliation(invalid, { reportId: 'nope' }, KEY),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.reportId);
      return true;
    }
  );
  assert.equal(invalid.calls.length, 0);
});

test('listAdminReconciliationRuns maps filters and normalizes populated reports', async () => {
  const session = createSession(() =>
    envelope({
      runs: {
        results: [RAW_RUN],
        page: '3',
        limit: '5',
        totalPages: '4',
        totalResults: '17',
      },
    })
  );

  const result = await listAdminReconciliationRuns(session, {
    status: 'completed',
    provider: 'stripe',
    report: REPORT_ID,
    page: '3',
    limit: '5',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/admin/reconciliation/runs');
  assert.equal(url.searchParams.get('status'), 'completed');
  assert.equal(url.searchParams.get('provider'), 'stripe');
  assert.equal(url.searchParams.get('report'), REPORT_ID);
  assert.equal(url.searchParams.get('page'), '3');
  assert.equal(url.searchParams.get('limit'), '5');
  assert.equal(result.page, 3);
  assert.equal(result.limit, 5);
  assert.equal(result.totalPages, 4);
  assert.equal(result.totalResults, 17);
  assert.equal(result.runs.length, 1);
  assert.equal(result.runs[0].id, RUN_ID);
  assert.equal(result.runs[0].report.id, REPORT_ID);
  assert.equal(result.runs[0].report.provider, 'stripe');
  assert.equal(result.runs[0].report.rowCount, 2);

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => listAdminReconciliationRuns(invalid, { report: 'nope' }),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.ok(error.errors.report);
      return true;
    }
  );
  assert.equal(invalid.calls.length, 0);

  const run = await getAdminReconciliationRun(
    createSession(() => envelope({ run: RAW_RUN })),
    RUN_ID
  );
  assert.equal(run.id, RUN_ID);

  await assert.rejects(
    () => getAdminReconciliationRun(createSession(() => envelope({ run: RAW_RUN })), 'nope'),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.ok(error.errors.runId);
      return true;
    }
  );
});

test('listAdminReconciliationExceptions maps filters and normalizes related records', async () => {
  const session = createSession(() =>
    envelope({
      exceptions: {
        results: [RAW_EXCEPTION],
        page: '1',
        limit: '25',
        totalPages: '1',
        totalResults: '1',
      },
    })
  );

  const result = await listAdminReconciliationExceptions(session, {
    status: 'open',
    code: 'amount_mismatch',
    run: RUN_ID,
    provider: 'stripe',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/admin/reconciliation/exceptions');
  assert.equal(url.searchParams.get('status'), 'open');
  assert.equal(url.searchParams.get('code'), 'amount_mismatch');
  assert.equal(url.searchParams.get('run'), RUN_ID);
  assert.equal(url.searchParams.get('provider'), 'stripe');
  assert.equal(result.exceptions.length, 1);

  const exception = result.exceptions[0];
  assert.equal(exception.id, EXCEPTION_ID);
  assert.equal(exception.runId, RUN_ID);
  assert.equal(exception.reportId, REPORT_ID);
  assert.equal(exception.code, 'amount_mismatch');
  assert.equal(exception.payment.id, PAYMENT_ID);
  assert.equal(exception.payment.providerPaymentId, 'ch_1');
  assert.equal(exception.expectedAmountMinor, 12500);
  assert.equal(exception.actualAmountMinor, 12000);
  assert.equal(exception.status, 'open');

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => listAdminReconciliationExceptions(invalid, { code: 'nope' }),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.ok(error.errors.code);
      return true;
    }
  );
  assert.equal(invalid.calls.length, 0);

  const detail = await getAdminReconciliationException(
    createSession(() => envelope({ exception: RAW_EXCEPTION })),
    EXCEPTION_ID
  );
  assert.equal(detail.id, EXCEPTION_ID);

  await assert.rejects(
    () =>
      getAdminReconciliationException(
        createSession(() => envelope({ exception: RAW_EXCEPTION })),
        'nope'
      ),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.ok(error.errors.exceptionId);
      return true;
    }
  );
});

test('resolveAdminReconciliationException validates inputs, forwards the key and normalizes the exception', async () => {
  const resolved = {
    ...RAW_EXCEPTION,
    status: 'resolved',
    resolution: 'Matched a manual bank fee.',
    resolvedBy: { _id: USER_ID, username: 'jane', email: 'jane@example.com' },
    resolvedAt: '2026-02-03T09:00:00.000Z',
  };
  const session = createSession(() => envelope({ exception: resolved }));

  const exception = await resolveAdminReconciliationException(
    session,
    EXCEPTION_ID,
    { resolution: '  Matched a manual bank fee.  ' },
    KEY
  );
  const call = session.calls[0];

  assert.equal(
    call.path,
    `/v1/admin/reconciliation/exceptions/${EXCEPTION_ID}/resolve`
  );
  assert.equal(call.options.method, 'POST');
  assert.equal(call.options.headers['Idempotency-Key'], KEY);
  assert.deepEqual(call.options.body, { resolution: 'Matched a manual bank fee.' });
  assert.equal(exception.id, EXCEPTION_ID);
  assert.equal(exception.status, 'resolved');
  assert.equal(exception.resolution, 'Matched a manual bank fee.');
  assert.equal(exception.resolvedBy.username, 'jane');
  assert.equal(exception.resolvedAt, '2026-02-03T09:00:00.000Z');

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => resolveAdminReconciliationException(invalid, EXCEPTION_ID, {}),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.resolution);
      return true;
    }
  );
  await assert.rejects(
    () =>
      resolveAdminReconciliationException(
        invalid,
        'nope',
        { resolution: 'Valid note' },
        KEY
      ),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.ok(error.errors.exceptionId);
      return true;
    }
  );
  assert.equal(invalid.calls.length, 0);

  const generatedSession = createSession(() => envelope({ exception: resolved }));
  await resolveAdminReconciliationException(
    generatedSession,
    EXCEPTION_ID,
    { resolution: 'Valid note' },
    undefined
  );
  assert.match(
    generatedSession.calls[0].options.headers['Idempotency-Key'],
    UUID_PATTERN
  );
});

test('sendAdminError includes upstream details unchanged on 400 and omits them on 502', (t) => {
  t.mock.method(console, 'error', () => {});

  const details = {
    errors: [
      {
        row: 2,
        column: 'amountMinor',
        code: 'INVALID_AMOUNT',
        message: 'amountMinor must be a positive integer',
      },
    ],
    truncated: true,
  };
  const error = new AdminBffError(
    'Reconciliation CSV is invalid',
    400,
    'RECONCILIATION_CSV_INVALID',
    undefined,
    details
  );
  const res = createRes();

  sendAdminError(res, error, 'Safe fallback');
  assert.deepEqual(error.details, details);
  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, {
    ok: false,
    message: 'Reconciliation CSV is invalid',
    errorCode: 'RECONCILIATION_CSV_INVALID',
    details,
  });

  const upstream = Object.assign(new Error('secret upstream detail'), {
    status: 500,
    details: { errors: [{ message: 'must not leak' }] },
  });
  const failure = createRes();

  sendAdminError(failure, upstream, 'Safe fallback');
  assert.equal(failure.statusCode, 502);
  assert.deepEqual(failure.body, { ok: false, message: 'Safe fallback' });
  assert.equal('details' in failure.body, false);
});

test('adminRequest exposes reconciliation details on AdminClientError', async (t) => {
  const details = {
    errors: [
      {
        row: 2,
        column: 'amountMinor',
        code: 'INVALID_AMOUNT',
        message: 'amountMinor must be a positive integer',
      },
    ],
    truncated: true,
  };

  t.mock.method(globalThis, 'fetch', async () =>
    new Response(
      JSON.stringify({
        ok: false,
        message: 'Reconciliation CSV is invalid',
        errorCode: 'RECONCILIATION_CSV_INVALID',
        details,
      }),
      { status: 400, headers: { 'content-type': 'application/json' } }
    )
  );

  await assert.rejects(
    () =>
      adminRequest('/api/admin/reconciliation/imports/csv', {
        method: 'POST',
        body: {},
      }),
    (error) => {
      assert.ok(error instanceof AdminClientError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'RECONCILIATION_CSV_INVALID');
      assert.deepEqual(error.details, details);
      return true;
    }
  );
});
