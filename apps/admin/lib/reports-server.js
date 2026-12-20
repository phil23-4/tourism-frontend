// Server-side reporting and saved-report-view operations for the admin BFF.
//
// Report definitions, parameter validation and saved-view ownership live in
// the API. These wrappers validate ids and query parameters locally, forward
// only the fields the API understands, and unwrap the API envelopes.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  buildReportQueryString,
  isReportKey,
  isReportViewId,
  validateReportParameters,
  validateReportViewCreateInput,
  validateReportViewUpdateInput,
} from './reports.js';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function invalidViewId() {
  return new AdminBffError('Invalid saved report view id', 400, 'VALIDATION_ERROR', {
    viewId: 'Invalid saved report view id',
  });
}

function invalidReportKey() {
  return new AdminBffError('Choose a valid report', 400, 'VALIDATION_ERROR', {
    reportKey: 'Choose a valid report',
  });
}

function reportEntity(data, message) {
  const report = data?.report;

  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    throw new AdminBffError(message, 502);
  }

  return report;
}

function viewEntity(data, message) {
  const view = data?.view;

  if (!view || typeof view !== 'object' || Array.isArray(view)) {
    throw new AdminBffError(message, 502);
  }

  return view;
}

export async function listAdminReports(session) {
  const data = await callAdminApi(session, '/v1/admin/reports');

  if (!Array.isArray(data?.reports)) {
    throw new AdminBffError(
      'The API returned an unexpected report catalogue response.',
      502
    );
  }

  return data.reports;
}

export async function runAdminReport(session, reportKey, parameters = {}) {
  if (!isReportKey(reportKey)) throw invalidReportKey();

  const validation = validateReportParameters(parameters, { reportKey });

  if (!validation.valid) throw validationError(validation.errors);

  const query = buildReportQueryString(validation.value);
  const path = `/v1/admin/reports/${encodeURIComponent(reportKey)}/run${
    query ? `?${query}` : ''
  }`;
  const data = await callAdminApi(session, path);

  return reportEntity(
    data,
    'The API returned an unexpected report response.'
  );
}

export async function listAdminReportViews(session, input = {}) {
  const reportKey =
    typeof input === 'string' ? input : input?.reportKey || '';

  if (reportKey && !isReportKey(reportKey)) {
    throw validationError({
      reportKey: 'Choose a valid report to filter saved views.',
    });
  }

  const query = reportKey
    ? `?reportKey=${encodeURIComponent(reportKey)}`
    : '';
  const data = await callAdminApi(
    session,
    `/v1/admin/report-views${query}`
  );

  if (!Array.isArray(data?.views)) {
    throw new AdminBffError(
      'The API returned an unexpected saved report view list response.',
      502
    );
  }

  return data.views;
}

export async function createAdminReportView(session, input = {}) {
  const validation = validateReportViewCreateInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, '/v1/admin/report-views', {
    method: 'POST',
    body: validation.value,
    headers: { 'Idempotency-Key': randomUUID() },
  });

  return viewEntity(
    data,
    'The API returned an unexpected saved report view response.'
  );
}

export async function getAdminReportView(session, viewId) {
  if (!isReportViewId(viewId)) throw invalidViewId();

  const data = await callAdminApi(
    session,
    `/v1/admin/report-views/${viewId}`
  );

  return viewEntity(
    data,
    'The API returned an unexpected saved report view response.'
  );
}

export async function updateAdminReportView(session, viewId, input = {}) {
  if (!isReportViewId(viewId)) throw invalidViewId();

  const source =
    input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const hasParameters = source.parameters !== undefined;
  let reportKey = '';

  // Parameters are validated against the owning report's capabilities, which
  // are derived from the saved view rather than trusted from the request body.
  if (hasParameters) {
    const view = await getAdminReportView(session, viewId);
    reportKey = typeof view.reportKey === 'string' ? view.reportKey : '';
  }

  const validation = validateReportViewUpdateInput(source, { reportKey });

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `/v1/admin/report-views/${viewId}`,
    {
      method: 'PATCH',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return viewEntity(
    data,
    'The API returned an unexpected saved report view response.'
  );
}

export async function deleteAdminReportView(session, viewId) {
  if (!isReportViewId(viewId)) throw invalidViewId();

  await callAdminApi(session, `/v1/admin/report-views/${viewId}`, {
    method: 'DELETE',
  });
}

export async function runAdminReportView(session, viewId) {
  if (!isReportViewId(viewId)) throw invalidViewId();

  const data = await callAdminApi(
    session,
    `/v1/admin/report-views/${viewId}/run`
  );
  const report = reportEntity(
    data,
    'The API returned an unexpected saved report view run response.'
  );
  const view = viewEntity(
    data,
    'The API returned an unexpected saved report view run response.'
  );

  return { report, view };
}
