import test from 'node:test';
import assert from 'node:assert/strict';
import { Writable } from 'node:stream';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  ACCOUNTING_EXPORTS_API,
  ACCOUNTING_IDEMPOTENCY_KEY_PATTERN,
  accountingDownloadHeaders,
  createAdminAccountingExport,
  downloadAdminAccountingExport,
  getAdminAccountingExport,
  getAdminAccountingIntegrity,
  listAdminAccountingExporters,
  listAdminAccountingExports,
  resolveAccountingIdempotencyKey,
} from '../../lib/accounting-exports-server.js';
import { createAdminServerSession } from '../../lib/admin-server-session.js';
import exportsIndexHandler from '../../pages/api/admin/accounting/exports/index.js';
import downloadHandler from '../../pages/api/admin/accounting/exports/[exportId]/download.js';

process.env.NODE_ENV = 'test';

const EXPORT_ID = 'a'.repeat(24);
const OTHER_EXPORT_ID = 'd'.repeat(24);
const USER_ID = 'b'.repeat(24);

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const INTEGRITY_REPORT = {
  version: 1,
  generatedAt: '2026-12-24T12:00:00.000Z',
  currency: 'USD',
  ok: true,
  summary: { checksRun: 1, failedChecks: 0, issueCount: 0, checked: 2 },
  checks: {
    paymentTotals: {
      ok: true,
      checked: 2,
      issueCount: 0,
      issues: [],
    },
  },
};

const RAW_EXPORTERS = [
  {
    kind: 'accounting.ledger',
    permission: 'accounting.export',
    readPermission: 'accounting.read',
    formats: ['csv', 'jsonl'],
    description: 'Immutable ledger entries',
    schemaVersion: 1,
  },
  {
    kind: 'accounting.invoices',
    permission: 'accounting.export',
    readPermission: 'accounting.read',
    formats: ['csv', 'jsonl'],
    description: 'Issued invoices',
    schemaVersion: 1,
  },
  {
    kind: 'accounting.credit-notes',
    permission: 'accounting.export',
    readPermission: 'accounting.read',
    formats: ['csv', 'jsonl'],
    description: 'Issued credit notes',
    schemaVersion: 1,
  },
];

const RAW_EXPORT = {
  _id: EXPORT_ID,
  kind: 'accounting.ledger',
  format: 'csv',
  filters: {
    currency: 'USD',
    from: '2026-12-01T00:00:00.000Z',
  },
  requestedBy: {
    _id: USER_ID,
    username: 'jane',
    email: 'jane@example.com',
    role: 'admin',
  },
  status: 'completed',
  rowCount: 42,
  fileName: 'accounting.ledger-abc.csv',
  contentType: 'text/csv; charset=utf-8',
  fileSize: 2048,
  checksum: 'a'.repeat(64),
  error: null,
  startedAt: '2026-12-01T00:01:00.000Z',
  finishedAt: '2026-12-01T00:02:00.000Z',
  expiresAt: '2027-01-01T00:00:00.000Z',
  createdAt: '2026-12-01T00:00:00.000Z',
};

const ADMIN_USER = {
  id: USER_ID,
  username: 'admin',
  email: 'admin@example.com',
  role: 'admin',
};

const ADMIN_COOKIE =
  'admin_jwt=access-1; admin_refresh=refresh-1';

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

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function sessionRes() {
  const headers = {};

  return {
    headers,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return headers[name.toLowerCase()];
    },
  };
}

test('getAdminAccountingIntegrity validates filters and the report envelope', async () => {
  const session = createSession((path) => {
    assert.equal(path, '/v1/admin/accounting/integrity?currency=USD&limit=25');
    return envelope({ report: INTEGRITY_REPORT });
  });

  const result = await getAdminAccountingIntegrity(session, {
    currency: ' usd ',
    limit: '25',
  });
  assert.deepEqual(result.report, INTEGRITY_REPORT);

  const invalid = createSession(() => envelope({ report: INTEGRITY_REPORT }));
  await assert.rejects(
    () => getAdminAccountingIntegrity(invalid, { currency: 'GBP' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);

  const malformed = createSession(() => envelope({ report: { ok: true } }));
  await assert.rejects(
    () => getAdminAccountingIntegrity(malformed, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

function sessionReq() {
  return {
    headers: {
      cookie: 'admin_jwt=old-access; admin_refresh=old-refresh',
    },
  };
}

function jsonMockRes() {
  return {
    headers: {},
    statusCode: 200,
    body: undefined,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return this.headers[name.toLowerCase()];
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

function downloadMockRes() {
  const chunks = [];
  const res = new Writable({
    write(chunk, encoding, callback) {
      chunks.push(Buffer.from(chunk));
      callback();
    },
  });

  res.headers = {};
  res.statusCode = 200;
  res.body = undefined;
  res.setHeader = function setHeader(name, value) {
    this.headers[name.toLowerCase()] = value;
  };
  res.getHeader = function getHeader(name) {
    return this.headers[name.toLowerCase()];
  };
  res.status = function status(code) {
    this.statusCode = code;
    return this;
  };
  res.json = function json(body) {
    this.body = body;
    this.headers['content-type'] = 'application/json';
    this.end(JSON.stringify(body));
    return this;
  };
  res.text = function text() {
    return Buffer.concat(chunks).toString('utf8');
  };

  return res;
}

test('listAdminAccountingExporters unwraps the catalogue and hides non-accounting kinds', async () => {
  const session = createSession((path) => {
    assert.equal(path, `${ACCOUNTING_EXPORTS_API}/exporters`);
    return envelope({
      exporters: [
        ...RAW_EXPORTERS,
        {
          kind: 'audit.logs',
          permission: 'audit.export',
          readPermission: 'audit.read',
          formats: ['csv'],
          description: 'Audit log',
          schemaVersion: 1,
        },
        {
          kind: 'accounting.payouts',
          formats: ['csv'],
          description: 'Not an accounting exporter yet',
          schemaVersion: 1,
        },
      ],
    });
  });

  const result = await listAdminAccountingExporters(session);

  assert.deepEqual(
    result.exporters.map((exporter) => exporter.kind),
    ['accounting.ledger', 'accounting.invoices', 'accounting.credit-notes']
  );
  assert.deepEqual(result.exporters[0].formats, ['csv', 'jsonl']);
  assert.equal(result.exporters[0].permission, 'accounting.export');
  assert.equal(result.exporters[0].readPermission, 'accounting.read');
  assert.equal(result.exporters[0].description, 'Immutable ledger entries');
  assert.equal(result.exporters[0].schemaVersion, 1);
  assert.equal(session.calls.length, 1);
});

test('listAdminAccountingExporters rejects malformed catalogue envelopes', async () => {
  for (const data of [
    { status: 'error', exporters: [] },
    { status: 'success' },
    { status: 'success', exporters: 'nope' },
    { status: 'success', exporters: [{ formats: ['csv'] }] },
    { status: 'success', exporters: ['not-an-object'] },
  ]) {
    const session = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () => listAdminAccountingExporters(session),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 502);
        return true;
      }
    );
  }

  const empty = await listAdminAccountingExporters(
    createSession(() =>
      envelope({
        exporters: [
          {
            kind: 'audit.logs',
            formats: ['csv'],
            description: 'Audit log',
            schemaVersion: 1,
          },
        ],
      })
    )
  );

  assert.deepEqual(empty.exporters, []);
});

test('listAdminAccountingExports validates filters before the API and maps the page', async () => {
  const session = createSession((path) => {
    assert.ok(path.startsWith(`${ACCOUNTING_EXPORTS_API}/exports?`));
    return envelope({
      exports: {
        results: [
          RAW_EXPORT,
          {
            id: OTHER_EXPORT_ID,
            kind: 'accounting.invoices',
            format: 'jsonl',
            status: 'queued',
          },
        ],
        page: '2',
        limit: '10',
        totalPages: '3',
        totalResults: '21',
      },
    });
  });

  const result = await listAdminAccountingExports(session, {
    status: 'completed',
    kind: 'accounting.ledger',
    requestedBy: ` ${USER_ID} `,
    page: '2',
    limit: '10',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, `${ACCOUNTING_EXPORTS_API}/exports`);
  assert.equal(url.searchParams.get('status'), 'completed');
  assert.equal(url.searchParams.get('kind'), 'accounting.ledger');
  assert.equal(url.searchParams.get('requestedBy'), USER_ID);
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');

  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);
  assert.equal(result.exports.length, 2);
  assert.equal(result.exports[0].id, EXPORT_ID);
  assert.equal(result.exports[0].requestedBy.username, 'jane');
  assert.equal(result.exports[0].requestedBy.email, 'jane@example.com');
  assert.deepEqual(result.exports[0].filters, RAW_EXPORT.filters);
  assert.equal(result.exports[1].id, OTHER_EXPORT_ID);
  assert.equal(result.exports[1].requestedBy.username, null);
  assert.equal(result.exports[1].status, 'queued');

  const defaultSession = createSession(() =>
    envelope({
      exports: {
        results: [],
        page: 1,
        limit: 25,
        totalPages: 0,
        totalResults: 0,
      },
    })
  );
  const defaults = await listAdminAccountingExports(defaultSession, {});
  const defaultUrl = new URL(defaultSession.calls[0].path, 'http://localhost');

  assert.equal(defaultUrl.searchParams.get('page'), '1');
  assert.equal(defaultUrl.searchParams.get('limit'), '25');
  assert.equal(defaultUrl.searchParams.has('status'), false);
  assert.equal(defaultUrl.searchParams.has('kind'), false);
  assert.equal(defaults.exports.length, 0);
  assert.equal(defaults.totalPages, 0);

  for (const input of [
    { status: 'running' },
    { kind: 'audit.logs' },
    { kind: 'accounting.unknown' },
    { requestedBy: 'nope' },
    { page: '0' },
    { limit: '101' },
    { limit: '0' },
    { page: 'abc' },
  ]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => listAdminAccountingExports(unused, input),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'VALIDATION_ERROR');
        assert.ok(Object.keys(error.errors).length > 0);
        return true;
      }
    );
    assert.equal(unused.calls.length, 0, JSON.stringify(input));
  }
});

test('listAdminAccountingExports rejects malformed page envelopes', async () => {
  for (const data of [
    { status: 'error' },
    { status: 'success' },
    { status: 'success', exports: 'nope' },
    { status: 'success', exports: { results: 'nope' } },
    { status: 'success', exports: { results: ['not-an-object'] } },
    { status: 'success', exports: { results: [{ kind: 'accounting.ledger' }] } },
  ]) {
    const session = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () => listAdminAccountingExports(session, {}),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 502);
        return true;
      }
    );
  }
});

test('getAdminAccountingExport validates the id before the API and unwraps the job', async () => {
  const invalid = createSession(() => {
    throw new Error('should not be called');
  });

  for (const id of ['nope', '', undefined, null, 'a'.repeat(23), 'g'.repeat(24)]) {
    await assert.rejects(
      () => getAdminAccountingExport(invalid, id),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'VALIDATION_ERROR');
        assert.ok(error.errors.exportId);
        return true;
      }
    );
  }

  assert.equal(invalid.calls.length, 0);

  const session = createSession((path) => {
    assert.equal(path, `${ACCOUNTING_EXPORTS_API}/exports/${EXPORT_ID}`);
    return envelope({ exportJob: RAW_EXPORT });
  });

  const job = await getAdminAccountingExport(session, EXPORT_ID);

  assert.equal(job.id, EXPORT_ID);
  assert.equal(job.kind, 'accounting.ledger');
  assert.equal(job.requestedBy.email, 'jane@example.com');
  assert.equal(job.finishedAt, '2026-12-01T00:02:00.000Z');
  assert.equal(job.createdAt, '2026-12-01T00:00:00.000Z');

  for (const data of [
    { status: 'error' },
    { status: 'success' },
    { status: 'success', exportJob: 'nope' },
    { status: 'success', exportJob: { kind: 'accounting.ledger' } },
  ]) {
    const malformed = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () => getAdminAccountingExport(malformed, EXPORT_ID),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 502);
        return true;
      }
    );
  }
});

test('createAdminAccountingExport validates input and forwards the payload with a generated key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `${ACCOUNTING_EXPORTS_API}/exports`);
    assert.equal(options.method, 'POST');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    assert.equal(
      ACCOUNTING_IDEMPOTENCY_KEY_PATTERN.test(
        options.headers['Idempotency-Key']
      ),
      true
    );
    assert.deepEqual(options.body, {
      kind: 'accounting.ledger',
      format: 'jsonl',
      filters: {
        from: '2026-12-01T00:00:00.000Z',
        currency: 'USD',
        type: 'charge',
        account: 'platform_cash',
      },
    });
    return envelope({ exportJob: RAW_EXPORT });
  });

  const job = await createAdminAccountingExport(session, {
    kind: 'accounting.ledger',
    format: 'jsonl',
    filters: {
      from: '2026-12-01',
      currency: 'USD',
      type: 'charge',
      account: 'platform_cash',
      status: 'ignored',
      company: 'ignored',
    },
  });

  assert.equal(session.calls.length, 1);
  assert.equal(job.id, EXPORT_ID);
  assert.equal(job.status, 'completed');
  assert.equal(job.fileSize, 2048);
});

test('createAdminAccountingExport forwards a valid client idempotency key', async () => {
  const key = 'export-key_2026.01:abc';
  const session = createSession((path, options) => {
    assert.equal(path, `${ACCOUNTING_EXPORTS_API}/exports`);
    assert.equal(options.headers['Idempotency-Key'], key);
    assert.deepEqual(options.body, {
      kind: 'accounting.invoices',
      format: 'csv',
      filters: {
        from: '2026-12-01T00:00:00.000Z',
        status: 'paid',
      },
    });
    return envelope({ exportJob: RAW_EXPORT });
  });

  const job = await createAdminAccountingExport(
    session,
    {
      kind: 'accounting.invoices',
      filters: { from: '2026-12-01', status: 'paid' },
    },
    { idempotencyKey: key }
  );

  assert.equal(job.id, EXPORT_ID);
  assert.equal(session.calls.length, 1);
});

test('createAdminAccountingExport rejects invalid idempotency keys before the API', async () => {
  for (const key of [
    'short',
    'has spaces in it',
    'x'.repeat(129),
    'bad$key123',
  ]) {
    const invalid = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () =>
        createAdminAccountingExport(
          invalid,
          { kind: 'accounting.ledger' },
          { idempotencyKey: key }
        ),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'IDEMPOTENCY_KEY_INVALID');
        assert.ok(error.errors.idempotencyKey);
        return true;
      }
    );
    assert.equal(invalid.calls.length, 0);
  }

  assert.match(resolveAccountingIdempotencyKey(undefined), UUID_PATTERN);
  assert.match(resolveAccountingIdempotencyKey(null), UUID_PATTERN);
  assert.match(resolveAccountingIdempotencyKey(''), UUID_PATTERN);
  assert.equal(
    resolveAccountingIdempotencyKey(['valid-key-1234']),
    'valid-key-1234'
  );
  assert.equal(
    resolveAccountingIdempotencyKey('x'.repeat(128)),
    'x'.repeat(128)
  );
});

test('create validation failures use the API error codes before any request', async () => {
  const cases = [
    [{ kind: 'reconciliation.runs' }, 'ACCOUNTING_EXPORT_KIND_INVALID', 'kind'],
    [{ kind: 'accounting.payouts' }, 'UNKNOWN_EXPORT_KIND', 'kind'],
    [{}, 'VALIDATION_ERROR', 'kind'],
    [{ kind: 'accounting.ledger', format: 'xlsx' }, 'UNSUPPORTED_EXPORT_FORMAT', 'format'],
    [
      { kind: 'accounting.ledger', filters: { currency: 'EUR' } },
      'INVALID_EXPORT_FILTERS',
      'currency',
    ],
    [
      { kind: 'accounting.invoices', filters: { status: 'paid_but_not' } },
      'INVALID_EXPORT_FILTERS',
      'status',
    ],
    [
      { kind: 'accounting.ledger', filters: { from: '2026-02-30' } },
      'INVALID_EXPORT_FILTERS',
      'from',
    ],
  ];

  for (const [input, errorCode, field] of cases) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => createAdminAccountingExport(unused, input),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, errorCode);
        assert.ok(error.errors[field], `${errorCode} ${field}`);
        return true;
      }
    );
    assert.equal(unused.calls.length, 0);
  }
});

test('createAdminAccountingExport rejects malformed job envelopes', async () => {
  for (const data of [
    { status: 'error' },
    { status: 'success' },
    { status: 'success', exportJob: 'nope' },
    { status: 'success', exportJob: { kind: 'accounting.ledger' } },
  ]) {
    const session = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () =>
        createAdminAccountingExport(session, { kind: 'accounting.ledger' }),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 502);
        return true;
      }
    );
  }
});

test('downloadAdminAccountingExport validates the id and returns the raw Response', async () => {
  const response = new Response('id,type\n1,charge\n', {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="ledger.csv"',
    },
  });
  const rawCalls = [];

  const session = {
    async requestRaw(path, options) {
      rawCalls.push({ path, options });
      return { ok: true, response };
    },
  };

  const result = await downloadAdminAccountingExport(session, EXPORT_ID);

  assert.equal(result, response);
  assert.equal(
    rawCalls[0].path,
    `${ACCOUNTING_EXPORTS_API}/exports/${EXPORT_ID}/download`
  );
  assert.equal(rawCalls[0].options.method, 'GET');
  assert.match(rawCalls[0].options.headers.Accept, /text\/csv/);
  assert.equal(await result.text(), 'id,type\n1,charge\n');

  const invalid = {
    async requestRaw() {
      throw new Error('should not be called');
    },
  };

  for (const id of ['nope', '', undefined, 'g'.repeat(24)]) {
    await assert.rejects(
      () => downloadAdminAccountingExport(invalid, id),
      (error) => {
        assert.ok(error instanceof AdminBffError);
        assert.equal(error.status, 400);
        assert.equal(error.errorCode, 'VALIDATION_ERROR');
        return true;
      }
    );
  }

  await assert.rejects(
    () =>
      downloadAdminAccountingExport(
        { async requestRaw() { return { ok: false, unauthorized: true }; } },
        EXPORT_ID
      ),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 401);
      return true;
    }
  );

  await assert.rejects(
    () => downloadAdminAccountingExport({}, EXPORT_ID),
    (error) => {
      assert.equal(error.status, 500);
      return true;
    }
  );
});

test('accountingDownloadHeaders only copies the attachment headers', () => {
  const response = new Response('x', {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="ledger.csv"',
      'content-length': '1',
      etag: '"abc"',
      'last-modified': 'Wed, 21 Dec 2026 01:00:00 GMT',
      'set-cookie': 'evil=1',
      'x-internal': 'hidden',
    },
  });

  assert.deepEqual(accountingDownloadHeaders(response), {
    'content-type': 'text/csv; charset=utf-8',
    'content-disposition': 'attachment; filename="ledger.csv"',
    'content-length': '1',
    etag: '"abc"',
    'last-modified': 'Wed, 21 Dec 2026 01:00:00 GMT',
  });
  assert.deepEqual(accountingDownloadHeaders(null), {});
});

test('requestRaw returns the raw download Response without parsing it as JSON', async (t) => {
  const calls = [];

  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    calls.push({ url: String(url), options });
    return new Response('id,type\n1,charge\n', {
      status: 200,
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': 'attachment; filename="ledger.csv"',
      },
    });
  });

  const res = sessionRes();
  const session = createAdminServerSession(sessionReq(), res);
  const result = await session.requestRaw(
    `/v1/admin/accounting/exports/${EXPORT_ID}/download`,
    { headers: { Accept: 'text/csv' } }
  );

  assert.equal(result.ok, true);
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.endsWith(`/v1/admin/accounting/exports/${EXPORT_ID}/download`));
  assert.equal(calls[0].options.headers.Authorization, 'Bearer old-access');
  assert.equal(calls[0].options.headers.Accept, 'text/csv');
  assert.equal(
    result.response.headers.get('content-type'),
    'text/csv; charset=utf-8'
  );
  assert.equal(
    result.response.headers.get('content-disposition'),
    'attachment; filename="ledger.csv"'
  );
  assert.equal(await result.response.text(), 'id,type\n1,charge\n');

  // The returned object contains only the Response, never the tokens.
  assert.deepEqual(Object.keys(result).sort(), ['ok', 'response']);
  assert.equal(result.response.headers.get('set-cookie'), null);
  assert.equal(
    JSON.stringify([...result.response.headers]).includes('old-access'),
    false
  );
  assert.equal(res.headers['set-cookie'], undefined);
});

test('requestRaw refreshes an expired access token once and retries the download', async (t) => {
  const calls = [];

  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const path = new URL(String(url)).pathname;

    calls.push({ path, options });

    if (path === '/v1/auth/refresh-tokens') {
      return jsonResponse({
        access: { token: 'new-access' },
        refresh: { token: 'new-refresh' },
      });
    }

    if (path === `/v1/admin/accounting/exports/${EXPORT_ID}/download`) {
      const authorization =
        options.headers?.Authorization || options.headers?.authorization;

      if (authorization === 'Bearer old-access') {
        return jsonResponse(
          { message: 'jwt expired', errorCode: 'TOKEN_EXPIRED' },
          401
        );
      }

      if (authorization === 'Bearer new-access') {
        return new Response('csv-bytes', {
          status: 200,
          headers: { 'content-type': 'text/csv' },
        });
      }
    }

    throw new Error(`unexpected fetch ${path}`);
  });

  const res = sessionRes();
  const session = createAdminServerSession(sessionReq(), res);
  const result = await session.requestRaw(
    `/v1/admin/accounting/exports/${EXPORT_ID}/download`
  );

  assert.equal(result.ok, true);
  assert.equal(await result.response.text(), 'csv-bytes');
  assert.deepEqual(
    calls.map((call) => call.path),
    [
      `/v1/admin/accounting/exports/${EXPORT_ID}/download`,
      '/v1/auth/refresh-tokens',
      `/v1/admin/accounting/exports/${EXPORT_ID}/download`,
    ]
  );
  assert.equal(calls[1].options.method, 'POST');
  assert.equal(calls[2].options.headers.Authorization, 'Bearer new-access');
  assert.ok(Array.isArray(res.headers['set-cookie']));
  assert.ok(
    res.headers['set-cookie'].some(
      (cookie) =>
        cookie.startsWith('admin_jwt=') && cookie.includes('new-access')
    )
  );
  assert.ok(
    res.headers['set-cookie'].some(
      (cookie) =>
        cookie.startsWith('admin_refresh=') &&
        cookie.includes('new-refresh')
    )
  );
  assert.deepEqual(Object.keys(result).sort(), ['ok', 'response']);
  assert.equal(result.response.headers.get('set-cookie'), null);
});

test('requestRaw clears the session after a second 401', async (t) => {
  let downloadCalls = 0;

  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const path = new URL(String(url)).pathname;

    if (path === '/v1/auth/refresh-tokens') {
      return jsonResponse({
        access: { token: 'new-access' },
        refresh: { token: 'new-refresh' },
      });
    }

    downloadCalls += 1;
    return jsonResponse({ message: 'expired', errorCode: 'TOKEN_EXPIRED' }, 401);
  });

  const res = sessionRes();
  const session = createAdminServerSession(sessionReq(), res);
  const result = await session.requestRaw(
    `/v1/admin/accounting/exports/${EXPORT_ID}/download`
  );

  assert.deepEqual(result, { ok: false, unauthorized: true });
  assert.equal(downloadCalls, 2);
  assert.ok(Array.isArray(res.headers['set-cookie']));
  assert.ok(
    res.headers['set-cookie'].some(
      (cookie) => cookie.startsWith('admin_jwt=') && /Max-Age=0/.test(cookie)
    )
  );
});

test('requestRaw does not refresh on an MFA 401 response', async (t) => {
  const calls = [];

  t.mock.method(globalThis, 'fetch', async (url) => {
    calls.push(String(url));
    return jsonResponse(
      { message: 'That code is not correct', errorCode: 'MFA_CODE_INVALID' },
      401
    );
  });

  const res = sessionRes();
  const session = createAdminServerSession(sessionReq(), res);
  const result = await session.requestRaw(
    `/v1/admin/accounting/exports/${EXPORT_ID}/download`
  );

  assert.equal(result.ok, true);
  assert.equal(result.response.status, 401);
  assert.equal(calls.length, 1);
  assert.equal(res.headers['set-cookie'], undefined);
  const payload = await result.response.json();

  assert.equal(payload.errorCode, 'MFA_CODE_INVALID');
});

test('requestRaw returns unauthorized without a session and never calls fetch', async (t) => {
  let calls = 0;

  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    return jsonResponse({});
  });

  const session = createAdminServerSession({ headers: {} }, sessionRes());
  const result = await session.requestRaw(
    `/v1/admin/accounting/exports/${EXPORT_ID}/download`
  );

  assert.deepEqual(result, { ok: false, unauthorized: true });
  assert.equal(calls, 0);
});

test('download BFF route streams the upstream attachment with its content headers', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const path = new URL(String(url)).pathname;

    if (path === '/v1/users/me') {
      return jsonResponse({ status: 'success', user: ADMIN_USER });
    }

    if (path === `/v1/admin/accounting/exports/${EXPORT_ID}/download`) {
      assert.equal(options.headers?.Authorization, 'Bearer access-1');
      return new Response('id,type\n1,charge\n', {
        status: 200,
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': 'attachment; filename="ledger.csv"',
        },
      });
    }

    throw new Error(`unexpected fetch ${path}`);
  });

  const res = downloadMockRes();

  await downloadHandler(
    {
      method: 'GET',
      query: { exportId: EXPORT_ID },
      headers: { cookie: ADMIN_COOKIE },
    },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['content-type'], 'text/csv; charset=utf-8');
  assert.equal(
    res.headers['content-disposition'],
    'attachment; filename="ledger.csv"'
  );
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.text(), 'id,type\n1,charge\n');
  assert.equal(res.body, undefined);
});

test('download BFF route proxies upstream JSON errors with the expiry status', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    const path = new URL(String(url)).pathname;

    if (path === '/v1/users/me') {
      return jsonResponse({ status: 'success', user: ADMIN_USER });
    }

    if (path === `/v1/admin/accounting/exports/${EXPORT_ID}/download`) {
      return jsonResponse(
        {
          status: 'error',
          message: 'Export file has expired',
          errorCode: 'EXPORT_EXPIRED',
        },
        410
      );
    }

    throw new Error(`unexpected fetch ${path}`);
  });

  const res = downloadMockRes();

  await downloadHandler(
    {
      method: 'GET',
      query: { exportId: EXPORT_ID },
      headers: { cookie: ADMIN_COOKIE },
    },
    res
  );

  assert.equal(res.statusCode, 410);
  assert.deepEqual(res.body, {
    ok: false,
    message: 'Export file has expired',
    errorCode: 'EXPORT_EXPIRED',
  });
  assert.equal(
    res.headers['content-type'],
    'application/json'
  );
});

test('download BFF route rejects an invalid export id before requesting a file', async (t) => {
  const paths = [];

  t.mock.method(globalThis, 'fetch', async (url) => {
    const path = new URL(String(url)).pathname;

    paths.push(path);

    if (path === '/v1/users/me') {
      return jsonResponse({ status: 'success', user: ADMIN_USER });
    }

    throw new Error(`unexpected fetch ${path}`);
  });

  const res = downloadMockRes();

  await downloadHandler(
    {
      method: 'GET',
      query: { exportId: 'not-an-id' },
      headers: { cookie: ADMIN_COOKIE },
    },
    res
  );

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.errorCode, 'VALIDATION_ERROR');
  assert.ok(res.body.errors.exportId);
  assert.equal(
    paths.some((path) => path.includes('/accounting/exports/')),
    false
  );
});

test('create BFF route returns 202 and forwards a valid client Idempotency-Key', async (t) => {
  const postCalls = [];

  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const path = new URL(String(url)).pathname;

    if (path === '/v1/users/me') {
      return jsonResponse({ status: 'success', user: ADMIN_USER });
    }

    if (path === '/v1/admin/accounting/exports' && options.method === 'POST') {
      postCalls.push(options);
      return jsonResponse({ status: 'success', exportJob: RAW_EXPORT }, 202);
    }

    throw new Error(`unexpected fetch ${options.method || 'GET'} ${path}`);
  });

  const res = jsonMockRes();

  await exportsIndexHandler(
    {
      method: 'POST',
      body: {
        kind: 'accounting.invoices',
        filters: { status: 'paid' },
      },
      headers: {
        cookie: ADMIN_COOKIE,
        origin: 'https://admin.test',
        host: 'admin.test',
        'idempotency-key': 'client-key-2026.01',
      },
    },
    res
  );

  assert.equal(res.statusCode, 202);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.exportJob.id, EXPORT_ID);
  assert.equal(postCalls.length, 1);
  assert.equal(postCalls[0].headers['Idempotency-Key'], 'client-key-2026.01');
  assert.deepEqual(JSON.parse(postCalls[0].body), {
    kind: 'accounting.invoices',
    format: 'csv',
    filters: { status: 'paid' },
  });
});
