import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  EXPORTS_API,
  createAdminExport,
  downloadAdminExport,
  exportDownloadHeaders,
  getAdminExport,
  listAdminExporters,
  listAdminExports,
  resolveExportIdempotencyKey,
} from '../../lib/exports-server.js';

const EXPORT_ID = 'c'.repeat(24);
const USER_ID = 'b'.repeat(24);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const RAW_EXPORTER = {
  kind: 'operations.bookings',
  permission: 'bookings.read',
  readPermission: 'bookings.read',
  formats: ['csv', 'jsonl'],
  description: 'Booking lifecycle and amounts',
  schemaVersion: 1,
};

const RAW_JOB = {
  _id: EXPORT_ID,
  kind: 'operations.bookings',
  format: 'csv',
  filters: { status: 'confirmed' },
  requestedBy: { _id: USER_ID, username: 'ops-admin', email: 'ops@example.com', role: 'admin' },
  status: 'completed',
  rowCount: 12,
  fileName: 'operations.bookings-c-1.csv',
  contentType: 'text/csv',
  fileSize: 2048,
  checksum: 'abc123',
  error: null,
  requestId: 'req-1',
  startedAt: '2026-12-21T10:00:00.000Z',
  finishedAt: '2026-12-21T10:01:00.000Z',
  expiresAt: '2026-12-28T10:01:00.000Z',
};

function createSession(handler) {
  const calls = [];
  const rawCalls = [];

  return {
    calls,
    rawCalls,
    async request(path, options) {
      calls.push({ path, options });
      return handler(path, options);
    },
    async requestRaw(path, options) {
      rawCalls.push({ path, options });
      return handler(path, options);
    },
  };
}

function envelope(data) {
  return { ok: true, data: { status: 'success', ...data } };
}

test('listAdminExporters maps the catalogue and normalizes descriptors', async () => {
  const session = createSession((path) => {
    assert.equal(path, `${EXPORTS_API}/exporters`);
    return envelope({ exporters: [RAW_EXPORTER] });
  });

  const result = await listAdminExporters(session);

  assert.equal(result.exporters.length, 1);
  assert.equal(result.exporters[0].kind, 'operations.bookings');
  assert.deepEqual(result.exporters[0].formats, ['csv', 'jsonl']);
  assert.equal(session.calls.length, 1);
});

test('listAdminExports validates the query and normalizes jobs', async () => {
  const session = createSession((path) => {
    assert.match(path, /^\/v1\/admin\/exports\?/);
    assert.match(path, /status=completed/);
    assert.match(path, /kind=operations.bookings/);
    assert.match(path, /requestedBy=b{24}/);
    assert.match(path, /page=2/);
    assert.match(path, /limit=10/);
    return envelope({
      exports: {
        results: [RAW_JOB],
        page: '2',
        limit: '10',
        totalPages: '3',
        totalResults: '21',
      },
    });
  });

  const result = await listAdminExports(session, {
    status: 'completed',
    kind: 'operations.bookings',
    requestedBy: USER_ID,
    page: '2',
    limit: '10',
  });

  assert.equal(result.exports.length, 1);
  assert.equal(result.exports[0].id, EXPORT_ID);
  assert.equal(result.exports[0].requestedBy.id, USER_ID);
  assert.equal(result.exports[0].rowCount, 12);
  assert.equal(result.page, 2);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);
});

test('listAdminExports rejects invalid filters before the API', async () => {
  const session = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => listAdminExports(session, { requestedBy: 'nope' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(session.calls.length, 0);
});

test('getAdminExport validates ids and normalizes the job', async () => {
  const session = createSession((path) => {
    assert.equal(path, `${EXPORTS_API}/${EXPORT_ID}`);
    return envelope({ exportJob: RAW_JOB });
  });

  const job = await getAdminExport(session, EXPORT_ID);
  assert.equal(job.id, EXPORT_ID);
  assert.equal(job.fileName, RAW_JOB.fileName);

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => getAdminExport(invalid, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);
});

test('createAdminExport posts validated filters with an idempotency key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, EXPORTS_API);
    assert.equal(options.method, 'POST');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    assert.deepEqual(options.body, {
      kind: 'operations.bookings',
      format: 'csv',
      filters: {
        from: '2026-12-01T00:00:00.000Z',
        status: 'confirmed',
      },
    });
    return envelope({ exportJob: { ...RAW_JOB, status: 'queued' } });
  });

  const job = await createAdminExport(session, {
    kind: 'operations.bookings',
    format: 'csv',
    filters: { from: '2026-12-01', status: 'confirmed' },
  });

  assert.equal(job.id, EXPORT_ID);
  assert.equal(job.status, 'queued');
});

test('resolveExportIdempotencyKey accepts valid keys, generates missing ones and rejects bad ones', () => {
  assert.equal(resolveExportIdempotencyKey('export-key-12345678'), 'export-key-12345678');
  assert.match(resolveExportIdempotencyKey(undefined), UUID_PATTERN);
  assert.throws(
    () => resolveExportIdempotencyKey('short'),
    (error) => error instanceof AdminBffError && error.errorCode === 'IDEMPOTENCY_KEY_INVALID'
  );
});

test('createAdminExport rejects invalid payloads and malformed envelopes', async () => {
  const invalid = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => createAdminExport(invalid, { kind: 'operations.bookings', format: 'xlsx' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);

  const malformed = createSession(() => envelope({}));
  await assert.rejects(
    () => createAdminExport(malformed, { kind: 'operations.bookings' }),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('downloadAdminExport proxies through requestRaw and copies safe headers', async () => {
  const response = new Response('a,b\n1,2\n', {
    status: 200,
    headers: {
      'content-type': 'text/csv',
      'content-disposition': 'attachment; filename="export.csv"',
      'set-cookie': 'private=1',
    },
  });
  const session = createSession(async (path, options) => {
    assert.equal(path, `${EXPORTS_API}/${EXPORT_ID}/download`);
    assert.equal(options.method, 'GET');
    return { ok: true, response };
  });

  const upstream = await downloadAdminExport(session, EXPORT_ID);
  assert.equal(upstream, response);

  const headers = exportDownloadHeaders(upstream);
  assert.equal(headers['content-type'], 'text/csv');
  assert.equal(headers['content-disposition'], 'attachment; filename="export.csv"');
  assert.equal('set-cookie' in headers, false);

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => downloadAdminExport(invalid, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
});
