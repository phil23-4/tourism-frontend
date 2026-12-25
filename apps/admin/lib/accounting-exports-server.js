// Server-side accounting export operations for the admin BFF routes.
//
// The API mounts these routes at /v1/admin/accounting. Every JSON response is
// wrapped in `{ status: 'success', ... }`:
//   exporters -> { exporters }
//   list      -> { exports: { results, page, limit, totalPages, totalResults } }
//   detail    -> { exportJob }
//   create    -> 202 { exportJob }
// Downloads are raw binary attachments, so they use the session's requestRaw()
// path and are proxied by the dedicated BFF download route (never parsed as
// JSON here).
//
// Every wrapper validates ids and inputs locally, forwards only fields the API
// understands, and attaches a fresh Idempotency-Key to create when the client
// did not supply a valid one. The API remains the authority on accounting.read
// (list/detail) and accounting.export (create/download) permissions.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  buildIntegrityQuery,
  validateIntegrityQuery,
} from './accounting-integrity.js';
import {
  ACCOUNTING_EXPORT_KINDS,
  buildAccountingExportCreateBody,
  buildAccountingExportListQuery,
  isAccountingExportId,
  normalizeAccountingExportJob,
  normalizeAccountingExporter,
  validateAccountingExportListQuery,
  validateCreateAccountingExportInput,
} from './accounting-exports.js';

export const ACCOUNTING_EXPORTS_API = '/v1/admin/accounting';

function isIntegrityReport(value) {
  if (!isPlainObject(value) || typeof value.ok !== 'boolean') return false;
  if (!isPlainObject(value.summary) || !isPlainObject(value.checks)) {
    return false;
  }

  return Object.values(value.checks).every(
    (check) =>
      isPlainObject(check) &&
      typeof check.ok === 'boolean' &&
      Number.isInteger(check.checked) &&
      Number.isInteger(check.issueCount) &&
      Array.isArray(check.issues)
  );
}

export const ACCOUNTING_IDEMPOTENCY_KEY_PATTERN =
  /^[A-Za-z0-9._:-]{8,128}$/;

export const ACCOUNTING_DOWNLOAD_HEADERS = Object.freeze([
  'content-type',
  'content-disposition',
  'content-length',
  'etag',
  'last-modified',
]);

const UNEXPECTED = Object.freeze({
  exporters: 'The API returned an unexpected accounting exporter catalogue response.',
  list: 'The API returned an unexpected accounting export list response.',
  detail: 'The API returned an unexpected accounting export detail response.',
  job: 'The API returned an unexpected accounting export response.',
});

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors, errorCode = 'VALIDATION_ERROR') {
  return new AdminBffError(
    firstError(errors),
    400,
    errorCode,
    errors
  );
}

function invalidExportId() {
  return new AdminBffError(
    'Invalid export id',
    400,
    'VALIDATION_ERROR',
    { exportId: 'Invalid export id' }
  );
}

function assertSuccessEnvelope(data, message) {
  if (!isPlainObject(data) || data.status !== 'success') {
    throw new AdminBffError(message, 502);
  }

  return data;
}

function exportJobEntity(data, message) {
  const raw = data?.exportJob;

  if (!isPlainObject(raw)) throw new AdminBffError(message, 502);

  const exportJob = normalizeAccountingExportJob(raw);

  if (!exportJob.id) throw new AdminBffError(message, 502);

  return exportJob;
}

export async function listAdminAccountingExporters(session) {
  const data = await callAdminApi(
    session,
    `${ACCOUNTING_EXPORTS_API}/exporters`
  );
  const message = UNEXPECTED.exporters;
  const payload = assertSuccessEnvelope(data, message);

  if (!Array.isArray(payload.exporters)) {
    throw new AdminBffError(message, 502);
  }

  const exporters = [];

  for (const entry of payload.exporters) {
    if (!isPlainObject(entry)) throw new AdminBffError(message, 502);

    const exporter = normalizeAccountingExporter(entry);

    if (!exporter.kind) throw new AdminBffError(message, 502);

    // The accounting BFF never surfaces a non-accounting (or unknown)
    // exporter, even if the upstream filter were to change.
    if (!ACCOUNTING_EXPORT_KINDS.includes(exporter.kind)) continue;

    exporters.push(exporter);
  }

  return { exporters };
}

export async function getAdminAccountingIntegrity(session, input = {}) {
  const validation = validateIntegrityQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${ACCOUNTING_EXPORTS_API}/integrity${buildIntegrityQuery(
      validation.value
    )}`
  );
  const message =
    'The API returned an unexpected financial-integrity report.';

  if (data?.status !== 'success' || !isIntegrityReport(data.report)) {
    throw new AdminBffError(message, 502);
  }

  return { report: data.report };
}

export async function listAdminAccountingExports(session, input = {}) {
  const validation = validateAccountingExportListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit } = validation.value;
  const data = await callAdminApi(
    session,
    `${ACCOUNTING_EXPORTS_API}/exports?${buildAccountingExportListQuery(
      validation.value
    )}`
  );
  const message = UNEXPECTED.list;
  const payload = assertSuccessEnvelope(data, message);
  const pageData = payload.exports;

  if (!isPlainObject(pageData) || !Array.isArray(pageData.results)) {
    throw new AdminBffError(message, 502);
  }

  const exportJobs = pageData.results.map((entry) => {
    if (!isPlainObject(entry)) throw new AdminBffError(message, 502);

    const exportJob = normalizeAccountingExportJob(entry);

    if (!exportJob.id) throw new AdminBffError(message, 502);

    return exportJob;
  });

  return {
    exports: exportJobs,
    page: Math.max(1, Number(pageData.page) || page),
    limit: Math.max(1, Number(pageData.limit) || limit),
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminAccountingExport(session, exportId) {
  if (!isAccountingExportId(exportId)) throw invalidExportId();

  const data = await callAdminApi(
    session,
    `${ACCOUNTING_EXPORTS_API}/exports/${exportId}`
  );
  const message = UNEXPECTED.detail;

  return exportJobEntity(assertSuccessEnvelope(data, message), message);
}

export function resolveAccountingIdempotencyKey(value) {
  const headerValue = Array.isArray(value) ? value[0] : value;

  if (headerValue === undefined || headerValue === null || headerValue === '') {
    return randomUUID();
  }

  if (
    typeof headerValue !== 'string' ||
    !ACCOUNTING_IDEMPOTENCY_KEY_PATTERN.test(headerValue)
  ) {
    throw new AdminBffError(
      'Idempotency-Key must be 8-128 characters using letters, numbers, dot, underscore, colon or hyphen.',
      400,
      'IDEMPOTENCY_KEY_INVALID',
      {
        idempotencyKey:
          'Idempotency-Key must be 8-128 characters using letters, numbers, dot, underscore, colon or hyphen.',
      }
    );
  }

  return headerValue;
}

export async function createAdminAccountingExport(
  session,
  input = {},
  options = {}
) {
  const validation = validateCreateAccountingExportInput(input);

  if (!validation.valid) {
    throw validationError(validation.errors, validation.errorCode);
  }

  const idempotencyKey = resolveAccountingIdempotencyKey(
    options.idempotencyKey
  );
  const body = buildAccountingExportCreateBody(validation.value);
  const data = await callAdminApi(session, `${ACCOUNTING_EXPORTS_API}/exports`, {
    method: 'POST',
    body,
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  const message = UNEXPECTED.job;

  return exportJobEntity(assertSuccessEnvelope(data, message), message);
}

// Returns the raw upstream fetch Response for the download. The caller proxies
// its status, headers and bytes; JSON error responses stay the API's own.
export async function downloadAdminAccountingExport(session, exportId) {
  if (!isAccountingExportId(exportId)) throw invalidExportId();

  if (typeof session?.requestRaw !== 'function') {
    throw new AdminBffError(
      'The admin session does not support export downloads.',
      500
    );
  }

  const result = await session.requestRaw(
    `${ACCOUNTING_EXPORTS_API}/exports/${exportId}/download`,
    {
      method: 'GET',
      headers: {
        Accept: 'text/csv, application/x-ndjson, application/json',
      },
    }
  );

  if (!result.ok) {
    throw new AdminBffError('Please sign in again.', 401);
  }

  return result.response;
}

// Only the headers that describe the attachment (and its caching metadata)
// are copied from the upstream response. The API never sets cookies on this
// route, and nothing else from its header bag is trusted.
export function accountingDownloadHeaders(response) {
  const headers = {};

  for (const name of ACCOUNTING_DOWNLOAD_HEADERS) {
    const value = response?.headers?.get?.(name);

    if (value) headers[name] = value;
  }

  return headers;
}
