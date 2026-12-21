// Server-side general export-centre operations for the admin BFF.
//
// The API mounts these routes at /v1/admin/exports. JSON envelopes are
// validated strictly below; downloads are raw attachments and use the admin
// session's requestRaw() path so they can be streamed through the dedicated
// BFF download proxy.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  buildExportListQuery,
  isExportId,
  normalizeExportJob,
  normalizeExporter,
  validateCreateExportInput,
  validateExportListQuery,
} from './exports.js';

export const EXPORTS_API = '/v1/admin/exports';
export const EXPORT_IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;

export const EXPORT_DOWNLOAD_HEADERS = Object.freeze([
  'content-type',
  'content-disposition',
  'content-length',
  'etag',
  'last-modified',
]);

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors, errorCode = 'VALIDATION_ERROR') {
  return new AdminBffError(firstError(errors), 400, errorCode, errors);
}

function invalidExportId() {
  return new AdminBffError('Invalid export id', 400, 'VALIDATION_ERROR', {
    exportId: 'Invalid export id',
  });
}

function unexpected(message) {
  return new AdminBffError(message, 502);
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function exportJobEntity(raw, message) {
  if (!isPlainObject(raw)) throw unexpected(message);
  const job = normalizeExportJob(raw);
  if (!job.id) throw unexpected(message);
  return job;
}

export function resolveExportIdempotencyKey(value) {
  const headerValue = Array.isArray(value) ? value[0] : value;

  if (headerValue === undefined || headerValue === null || headerValue === '') {
    return randomUUID();
  }

  if (
    typeof headerValue !== 'string' ||
    !EXPORT_IDEMPOTENCY_KEY_PATTERN.test(headerValue)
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

export async function listAdminExporters(session) {
  const data = await callAdminApi(session, `${EXPORTS_API}/exporters`);

  if (!Array.isArray(data?.exporters)) {
    throw unexpected('The API returned an unexpected exporter catalogue response.');
  }

  const exporters = [];

  for (const entry of data.exporters) {
    if (!isPlainObject(entry)) {
      throw unexpected('The API returned an unexpected exporter catalogue response.');
    }
    const exporter = normalizeExporter(entry);
    if (!exporter.kind) {
      throw unexpected('The API returned an unexpected exporter catalogue response.');
    }
    exporters.push(exporter);
  }

  return { exporters };
}

export async function listAdminExports(session, input = {}) {
  const validation = validateExportListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${EXPORTS_API}?${buildExportListQuery(validation.value)}`
  );
  const pageData = data?.exports;

  if (!isPlainObject(pageData) || !Array.isArray(pageData.results)) {
    throw unexpected('The API returned an unexpected export list response.');
  }

  return {
    exports: pageData.results.map((entry) =>
      exportJobEntity(entry, 'The API returned an unexpected export list response.')
    ),
    page: Math.max(1, Number(pageData.page) || validation.value.page),
    limit: Math.max(1, Number(pageData.limit) || validation.value.limit),
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminExport(session, exportId) {
  if (!isExportId(exportId)) throw invalidExportId();

  const data = await callAdminApi(
    session,
    `${EXPORTS_API}/${encodeURIComponent(exportId)}`
  );

  return exportJobEntity(
    data?.exportJob,
    'The API returned an unexpected export detail response.'
  );
}

export async function createAdminExport(session, input = {}, options = {}) {
  const validation = validateCreateExportInput(input);

  if (!validation.valid) {
    throw validationError(validation.errors, validation.errorCode);
  }

  const idempotencyKey = resolveExportIdempotencyKey(options.idempotencyKey);
  const data = await callAdminApi(session, EXPORTS_API, {
    method: 'POST',
    body: validation.value,
    headers: { 'Idempotency-Key': idempotencyKey },
  });

  return exportJobEntity(
    data?.exportJob,
    'The API returned an unexpected export response.'
  );
}

export async function downloadAdminExport(session, exportId) {
  if (!isExportId(exportId)) throw invalidExportId();

  if (typeof session?.requestRaw !== 'function') {
    throw new AdminBffError(
      'The admin session does not support export downloads.',
      500
    );
  }

  const result = await session.requestRaw(
    `${EXPORTS_API}/${encodeURIComponent(exportId)}/download`,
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

export function exportDownloadHeaders(response) {
  const headers = {};

  for (const name of EXPORT_DOWNLOAD_HEADERS) {
    const value = response?.headers?.get?.(name);
    if (value) headers[name] = value;
  }

  return headers;
}
