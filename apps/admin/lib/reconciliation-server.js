// Server-side reconciliation operations for the admin BFF routes.
//
// The API mounts these routes at /v1/admin/reconciliation. Every response is
// wrapped in `{ status: 'success', ... }`:
//   reports list   -> { reports: { results, page, limit, totalPages, totalResults } }
//   report detail  -> { report }
//   import JSON    -> { report }         (201)
//   import CSV     -> { report }         (201, multipart `file` + fields)
//   runs list      -> { runs: { results, ... } }
//   run detail     -> { run }
//   start run      -> { run }            (201)
//   exceptions     -> { exceptions: { results, ... } }
//   exception      -> { exception }
//   resolve        -> { exception }
// Every wrapper validates ids and inputs locally, forwards only fields the API
// understands, attaches an Idempotency-Key to each state-changing call (the
// caller's key when supplied, otherwise a generated one), unwraps the success
// envelope strictly and normalises the result.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import { readMultipartFormData } from './multipart.js';
import {
  RECONCILIATION_CSV_MAX_BYTES,
  buildReconciliationExceptionListQuery,
  buildReconciliationReportListQuery,
  buildReconciliationRunListQuery,
  isReconciliationObjectId,
  isValidIdempotencyKey,
  normalizeReconciliationException,
  normalizeReconciliationRun,
  normalizeSettlementReport,
  validateReconciliationCsvMetadata,
  validateReconciliationExceptionListQuery,
  validateReconciliationImportInput,
  validateReconciliationReportListQuery,
  validateReconciliationResolveInput,
  validateReconciliationRunInput,
  validateReconciliationRunListQuery,
} from './reconciliation.js';

export const RECONCILIATION_API = '/v1/admin/reconciliation';

// Leaves headroom for multipart boundaries and the small text fields.
export const RECONCILIATION_CSV_MULTIPART_OVERHEAD_BYTES = 256 * 1024;

const UNEXPECTED = Object.freeze({
  reports:
    'The API returned an unexpected reconciliation report list response.',
  report: 'The API returned an unexpected settlement report response.',
  runs: 'The API returned an unexpected reconciliation run list response.',
  run: 'The API returned an unexpected reconciliation run response.',
  exceptions:
    'The API returned an unexpected reconciliation exception list response.',
  exception:
    'The API returned an unexpected reconciliation exception response.',
});

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function invalidIdError(kind, field) {
  return new AdminBffError(
    `Invalid ${kind} id`,
    400,
    'VALIDATION_ERROR',
    { [field]: `Enter a valid ${kind} id (24 hexadecimal characters)` }
  );
}

function invalidIdempotencyKeyError() {
  return new AdminBffError(
    'Idempotency-Key must be 8-128 characters',
    400,
    'IDEMPOTENCY_KEY_INVALID'
  );
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function assertSuccessEnvelope(data, message) {
  if (!isPlainObject(data) || data.status !== 'success') {
    throw new AdminBffError(message, 502);
  }

  return data;
}

function entityFromData(data, property, message, normalize) {
  const raw = data?.[property];

  if (!isPlainObject(raw)) throw new AdminBffError(message, 502);

  const entity = normalize(raw);

  if (!entity.id) throw new AdminBffError(message, 502);

  return entity;
}

function listPageFromData(data, property, message, fallback, normalize) {
  const payload = assertSuccessEnvelope(data, message);
  const pageData = payload[property];

  if (!isPlainObject(pageData) || !Array.isArray(pageData.results)) {
    throw new AdminBffError(message, 502);
  }

  const items = pageData.results.map((entry) => {
    if (!isPlainObject(entry)) throw new AdminBffError(message, 502);

    const item = normalize(entry);

    if (!item.id) throw new AdminBffError(message, 502);

    return item;
  });

  return {
    items,
    page: Math.max(1, Number(pageData.page) || fallback.page),
    limit: Math.max(1, Number(pageData.limit) || fallback.limit),
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

// Resolves the Idempotency-Key sent to the API. A missing key is generated
// server-side; a present key must match the API's pattern and is forwarded
// unchanged (trimmed of transport whitespace).
export function resolveReconciliationIdempotencyKey(value) {
  let provided = value;

  if (Array.isArray(provided)) provided = provided[0];

  if (provided === undefined || provided === null) return randomUUID();
  if (typeof provided !== 'string') throw invalidIdempotencyKeyError();

  const trimmed = provided.trim();

  if (!trimmed) return randomUUID();
  if (!isValidIdempotencyKey(trimmed)) throw invalidIdempotencyKeyError();

  return trimmed;
}

export async function listAdminReconciliationReports(session, input = {}) {
  const validation = validateReconciliationReportListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${RECONCILIATION_API}/reports?${buildReconciliationReportListQuery(validation.value)}`
  );
  const result = listPageFromData(
    data,
    'reports',
    UNEXPECTED.reports,
    validation.value,
    normalizeSettlementReport
  );

  return {
    reports: result.items,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
    totalResults: result.totalResults,
  };
}

export async function getAdminReconciliationReport(session, reportId) {
  const id = typeof reportId === 'string' ? reportId.trim() : '';

  if (!isReconciliationObjectId(id)) {
    throw invalidIdError('report', 'reportId');
  }

  const data = await callAdminApi(
    session,
    `${RECONCILIATION_API}/reports/${id}`
  );
  const message = UNEXPECTED.report;

  return entityFromData(
    assertSuccessEnvelope(data, message),
    'report',
    message,
    normalizeSettlementReport
  );
}

export async function importAdminReconciliationReport(
  session,
  input = {},
  idempotencyKey
) {
  const validation = validateReconciliationImportInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const key = resolveReconciliationIdempotencyKey(idempotencyKey);
  const data = await callAdminApi(session, `${RECONCILIATION_API}/imports`, {
    method: 'POST',
    body: validation.value,
    headers: { 'Idempotency-Key': key },
  });
  const message = UNEXPECTED.report;

  return entityFromData(
    assertSuccessEnvelope(data, message),
    'report',
    message,
    normalizeSettlementReport
  );
}

function isFileLike(value) {
  return (
    value &&
    typeof value === 'object' &&
    typeof value.name === 'string' &&
    typeof value.arrayBuffer === 'function'
  );
}

function readUploadField(source, field) {
  if (!source || typeof source.get !== 'function') return undefined;

  const value = source.get(field);

  if (isFileLike(value)) return undefined;

  return typeof value === 'string' ? value : undefined;
}

// Builds the small, whitelisted FormData forwarded to the CSV import route:
// only `file`, `provider`, `periodStart`, `periodEnd` and optional `source`.
export function buildReconciliationCsvFormData(source) {
  if (!source || typeof source.get !== 'function') {
    throw new AdminBffError('Could not read the uploaded file', 400);
  }

  const files =
    typeof source.getAll === 'function'
      ? source.getAll('file').filter(isFileLike)
      : [source.get('file')].filter(isFileLike);

  if (files.length === 0) {
    throw new AdminBffError(
      'A CSV file is required in the file field',
      400,
      'RECONCILIATION_CSV_FILE_REQUIRED'
    );
  }

  if (files.length > 1) {
    throw new AdminBffError(
      'Upload one CSV file at a time',
      400,
      'VALIDATION_ERROR',
      { file: 'Upload one CSV file at a time' }
    );
  }

  const file = files[0];
  const size = Number(file.size);

  if (Number.isFinite(size) && size > RECONCILIATION_CSV_MAX_BYTES) {
    throw new AdminBffError(
      'Choose a CSV file no larger than 2 MB',
      413,
      'RECONCILIATION_CSV_TOO_LARGE',
      { file: 'CSV file is too large' }
    );
  }

  const validation = validateReconciliationCsvMetadata({
    provider: readUploadField(source, 'provider'),
    periodStart: readUploadField(source, 'periodStart'),
    periodEnd: readUploadField(source, 'periodEnd'),
    source: readUploadField(source, 'source'),
  });

  if (!validation.valid) throw validationError(validation.errors);

  const target = new FormData();

  target.append('file', file, file.name || 'reconciliation.csv');
  target.append('provider', validation.value.provider);
  target.append('periodStart', validation.value.periodStart);
  target.append('periodEnd', validation.value.periodEnd);

  if (validation.value.source) {
    target.append('source', validation.value.source);
  }

  return target;
}

export async function readAdminReconciliationCsvMultipart(req) {
  const source = await readMultipartFormData(req, {
    maxBytes:
      RECONCILIATION_CSV_MAX_BYTES +
      RECONCILIATION_CSV_MULTIPART_OVERHEAD_BYTES,
  });

  return buildReconciliationCsvFormData(source);
}

export async function importAdminReconciliationCsv(
  session,
  formData,
  idempotencyKey
) {
  const key = resolveReconciliationIdempotencyKey(idempotencyKey);
  const data = await callAdminApi(
    session,
    `${RECONCILIATION_API}/imports/csv`,
    {
      method: 'POST',
      body: formData,
      headers: { 'Idempotency-Key': key },
    }
  );
  const message = UNEXPECTED.report;

  return entityFromData(
    assertSuccessEnvelope(data, message),
    'report',
    message,
    normalizeSettlementReport
  );
}

export async function listAdminReconciliationRuns(session, input = {}) {
  const validation = validateReconciliationRunListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${RECONCILIATION_API}/runs?${buildReconciliationRunListQuery(validation.value)}`
  );
  const result = listPageFromData(
    data,
    'runs',
    UNEXPECTED.runs,
    validation.value,
    normalizeReconciliationRun
  );

  return {
    runs: result.items,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
    totalResults: result.totalResults,
  };
}

export async function getAdminReconciliationRun(session, runId) {
  const id = typeof runId === 'string' ? runId.trim() : '';

  if (!isReconciliationObjectId(id)) {
    throw invalidIdError('run', 'runId');
  }

  const data = await callAdminApi(
    session,
    `${RECONCILIATION_API}/runs/${id}`
  );
  const message = UNEXPECTED.run;

  return entityFromData(
    assertSuccessEnvelope(data, message),
    'run',
    message,
    normalizeReconciliationRun
  );
}

export async function runAdminReconciliation(
  session,
  input = {},
  idempotencyKey
) {
  const validation = validateReconciliationRunInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const key = resolveReconciliationIdempotencyKey(idempotencyKey);
  const data = await callAdminApi(session, `${RECONCILIATION_API}/runs`, {
    method: 'POST',
    body: validation.value,
    headers: { 'Idempotency-Key': key },
  });
  const message = UNEXPECTED.run;

  return entityFromData(
    assertSuccessEnvelope(data, message),
    'run',
    message,
    normalizeReconciliationRun
  );
}

export async function listAdminReconciliationExceptions(session, input = {}) {
  const validation = validateReconciliationExceptionListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${RECONCILIATION_API}/exceptions?${buildReconciliationExceptionListQuery(validation.value)}`
  );
  const result = listPageFromData(
    data,
    'exceptions',
    UNEXPECTED.exceptions,
    validation.value,
    normalizeReconciliationException
  );

  return {
    exceptions: result.items,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
    totalResults: result.totalResults,
  };
}

export async function getAdminReconciliationException(session, exceptionId) {
  const id = typeof exceptionId === 'string' ? exceptionId.trim() : '';

  if (!isReconciliationObjectId(id)) {
    throw invalidIdError('exception', 'exceptionId');
  }

  const data = await callAdminApi(
    session,
    `${RECONCILIATION_API}/exceptions/${id}`
  );
  const message = UNEXPECTED.exception;

  return entityFromData(
    assertSuccessEnvelope(data, message),
    'exception',
    message,
    normalizeReconciliationException
  );
}

export async function resolveAdminReconciliationException(
  session,
  exceptionId,
  input = {},
  idempotencyKey
) {
  const id = typeof exceptionId === 'string' ? exceptionId.trim() : '';

  if (!isReconciliationObjectId(id)) {
    throw invalidIdError('exception', 'exceptionId');
  }

  const validation = validateReconciliationResolveInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const key = resolveReconciliationIdempotencyKey(idempotencyKey);
  const data = await callAdminApi(
    session,
    `${RECONCILIATION_API}/exceptions/${id}/resolve`,
    {
      method: 'POST',
      body: validation.value,
      headers: { 'Idempotency-Key': key },
    }
  );
  const message = UNEXPECTED.exception;

  return entityFromData(
    assertSuccessEnvelope(data, message),
    'exception',
    message,
    normalizeReconciliationException
  );
}
