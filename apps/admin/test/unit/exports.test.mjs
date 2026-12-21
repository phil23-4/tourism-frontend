import test from 'node:test';
import assert from 'node:assert/strict';

import {
  exportDownloadUrl,
  exportErrorMessage,
  exportFilterEntries,
  exportFilterFields,
  exportFormatLabel,
  exportKindLabel,
  exportStatusLabel,
  exportStatusTone,
  formatExportFileSize,
  normalizeExportJob,
  normalizeExporter,
  validateCreateExportInput,
  validateExportListQuery,
  buildExportListQuery,
  isExportId,
} from '../../lib/exports.js';

const TOUR_ID = 'a'.repeat(24);
const USER_ID = 'b'.repeat(24);

test('export labels, tones and file sizes cover the export states', () => {
  assert.equal(exportStatusLabel('processing'), 'Processing');
  assert.equal(exportStatusTone('failed'), 'danger');
  assert.equal(exportFormatLabel('jsonl'), 'JSON Lines');
  assert.equal(exportKindLabel('operations.bookings'), 'Bookings');
  assert.equal(exportKindLabel('custom.kind'), 'custom.kind');
  assert.equal(formatExportFileSize(512), '512 B');
  assert.equal(formatExportFileSize(2048), '2 KB');
  assert.equal(formatExportFileSize(0), '0 B');
  assert.equal(formatExportFileSize(-1), '');
  assert.equal(
    exportDownloadUrl('abc'),
    '/api/admin/exports/abc/download'
  );
  assert.match(
    exportErrorMessage('EXPORT_ROW_LIMIT'),
    /more rows than the configured limit/
  );
  assert.equal(isExportId('a'.repeat(24)), true);
  assert.equal(isExportId('nope'), false);
});

test('export filter fields cover the operations and audit exporters', () => {
  const bookingFields = exportFilterFields('operations.bookings').map((field) => field.key);
  assert.ok(bookingFields.includes('from'));
  assert.ok(bookingFields.includes('to'));
  assert.ok(bookingFields.includes('status'));
  assert.ok(bookingFields.includes('departureFrom'));
  assert.ok(bookingFields.includes('tour'));

  const auditFields = exportFilterFields('audit.events').map((field) => field.key);
  assert.deepEqual(auditFields, [
    'from',
    'to',
    'action',
    'resourceType',
    'actorId',
    'resourceId',
  ]);

  assert.ok(exportFilterFields('operations.reviews').some((field) => field.key === 'minRating'));
  assert.ok(exportFilterFields('accounting.ledger').length > 0);
  assert.deepEqual(exportFilterFields('unknown.kind'), []);
});

test('validateExportListQuery trims and validates list filters', () => {
  const valid = validateExportListQuery({
    status: 'completed',
    kind: 'operations.bookings',
    requestedBy: ` ${USER_ID} `,
    page: '2',
    limit: '10',
  });

  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value, {
    status: 'completed',
    kind: 'operations.bookings',
    requestedBy: USER_ID,
    page: 2,
    limit: 10,
  });
  assert.equal(validateExportListQuery({}).value.page, 1);
  assert.equal(validateExportListQuery({}).value.limit, 25);
  assert.ok(validateExportListQuery({ status: 'done' }).errors.status);
  assert.ok(validateExportListQuery({ requestedBy: 'nope' }).errors.requestedBy);
  assert.ok(validateExportListQuery({ limit: '101' }).errors.limit);

  const query = buildExportListQuery({
    status: 'completed',
    kind: 'operations.bookings',
    requestedBy: USER_ID,
    page: 2,
    limit: 10,
  });
  assert.match(query, /page=2/);
  assert.match(query, /limit=10/);
  assert.match(query, /status=completed/);
  assert.match(query, /kind=operations.bookings/);
  assert.match(query, new RegExp(`requestedBy=${USER_ID}`));
});

test('validateCreateExportInput builds valid operations and audit filters', () => {
  const bookings = validateCreateExportInput({
    kind: 'operations.bookings',
    format: 'csv',
    filters: {
      from: '2026-12-01',
      to: '2026-12-15',
      status: 'confirmed',
      paymentStatus: 'deposit_paid',
      currency: 'USD',
      tour: TOUR_ID,
    },
  });

  assert.equal(bookings.valid, true);
  assert.deepEqual(bookings.value.filters, {
    from: '2026-12-01T00:00:00.000Z',
    to: '2026-12-15T23:59:59.999Z',
    status: 'confirmed',
    paymentStatus: 'deposit_paid',
    currency: 'USD',
    tour: TOUR_ID,
  });

  const audit = validateCreateExportInput({
    kind: 'audit.events',
    format: 'jsonl',
    filters: {
      action: ' booking.confirmed ',
      resourceType: 'booking',
      actorId: USER_ID,
    },
  });
  assert.equal(audit.valid, true);
  assert.equal(audit.value.filters.action, 'booking.confirmed');
  assert.equal(audit.value.filters.resourceType, 'booking');

  const people = validateCreateExportInput({
    kind: 'operations.people',
    filters: { active: 'true', isEmailVerified: 'false', role: ' admin ' },
  });
  assert.equal(people.valid, true);
  assert.deepEqual(people.value.filters, {
    active: 'true',
    isEmailVerified: 'false',
    role: 'admin',
  });
});

test('validateCreateExportInput rejects bad kinds, formats and filters', () => {
  const missing = validateCreateExportInput({});
  assert.equal(missing.valid, false);
  assert.ok(missing.errors.kind);

  const format = validateCreateExportInput({
    kind: 'operations.bookings',
    format: 'xlsx',
  });
  assert.equal(format.valid, false);
  assert.equal(format.errorCode, 'UNSUPPORTED_EXPORT_FORMAT');

  const status = validateCreateExportInput({
    kind: 'operations.bookings',
    filters: { status: 'not-a-status' },
  });
  assert.equal(status.valid, false);
  assert.equal(status.errorCode, 'INVALID_EXPORT_FILTERS');
  assert.ok(status.errors.status);

  const objectId = validateCreateExportInput({
    kind: 'operations.bookings',
    filters: { tour: 'nope' },
  });
  assert.equal(objectId.valid, false);
  assert.ok(objectId.errors.tour);

  const range = validateCreateExportInput({
    kind: 'operations.bookings',
    filters: { from: '2026-12-15', to: '2026-12-01' },
  });
  assert.equal(range.valid, false);
  assert.ok(range.errors.to);

  const reviewRange = validateCreateExportInput({
    kind: 'operations.reviews',
    filters: { minRating: '4', maxRating: '2' },
  });
  assert.equal(reviewRange.valid, false);
  assert.ok(reviewRange.errors.maxRating);

  const reviewCombo = validateCreateExportInput({
    kind: 'operations.reviews',
    filters: { rating: '5', minRating: '4' },
  });
  assert.equal(reviewCombo.valid, false);
  assert.ok(reviewCombo.errors.rating);
});

test('normalizeExporter and normalizeExportJob produce consistent UI shapes', () => {
  const exporter = normalizeExporter({
    kind: 'operations.bookings',
    permission: 'bookings.read',
    readPermission: 'bookings.read',
    formats: ['csv', 'jsonl', 'xlsx'],
    description: 'Bookings',
    schemaVersion: 2,
  });
  assert.equal(exporter.kind, 'operations.bookings');
  assert.deepEqual(exporter.formats, ['csv', 'jsonl']);
  assert.equal(exporter.schemaVersion, 2);

  const job = normalizeExportJob({
    _id: 'c'.repeat(24),
    kind: 'operations.bookings',
    format: 'jsonl',
    filters: { status: 'confirmed' },
    requestedBy: { _id: USER_ID, username: 'ops', email: 'ops@example.com', role: 'admin' },
    status: 'completed',
    rowCount: '2',
    fileSize: '1024',
    startedAt: '2026-12-21T10:00:00.000Z',
    finishedAt: '2026-12-21T10:01:00.000Z',
  });
  assert.equal(job.id, 'c'.repeat(24));
  assert.equal(job.requestedBy.id, USER_ID);
  assert.equal(job.rowCount, 2);
  assert.equal(job.fileSize, 1024);
  assert.equal(job.format, 'jsonl');
  assert.equal(job.status, 'completed');

  const entries = exportFilterEntries('operations.bookings', {
    status: 'confirmed',
    currency: 'USD',
    tour: TOUR_ID,
  });
  assert.ok(entries.some((entry) => entry.label === 'Booking status' && entry.value === 'Confirmed'));
  assert.ok(entries.some((entry) => entry.label === 'Tour ID' && entry.value === TOUR_ID));
});
