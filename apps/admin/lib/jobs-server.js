// Server-side job-health operations for the admin BFF.

import { AdminBffError, callAdminApi } from './admin-bff.js';
import { normalizeIds } from './recovery-server.js';
import { isJobName, validateJobsListQuery } from './jobs.js';

export const JOBS_API = '/v1/admin/jobs';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function unexpected(message) {
  return new AdminBffError(message, 502);
}

function normalizeSummary(raw) {
  const summary = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const [key, value] of Object.entries(summary)) {
    const count = Number(value);
    if (Number.isFinite(count) && count >= 0) out[key] = count;
  }
  return out;
}

export async function listAdminJobs(session, input = {}) {
  const validation = validateJobsListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const status = validation.value.status;
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const data = await callAdminApi(session, `${JOBS_API}${query}`);

  if (!Array.isArray(data?.jobs) || !Array.isArray(data?.locks)) {
    throw unexpected('The API returned an unexpected job health response.');
  }

  return {
    checkedAt: data.checkedAt || null,
    summary: normalizeSummary(data.summary),
    jobs: data.jobs.filter((entry) => entry && typeof entry === 'object').map(normalizeIds),
    locks: data.locks.filter((entry) => entry && typeof entry === 'object').map(normalizeIds),
  };
}

export async function getAdminJob(session, name) {
  if (!isJobName(name)) {
    throw new AdminBffError('Invalid job name', 400, 'VALIDATION_ERROR', {
      name: 'Job name must be between 1 and 100 characters',
    });
  }

  const data = await callAdminApi(
    session,
    `${JOBS_API}/${encodeURIComponent(name.trim())}`
  );

  if (!data?.job || typeof data.job !== 'object') {
    throw unexpected('The API returned an unexpected job health response.');
  }

  if (!Array.isArray(data?.locks)) {
    throw unexpected('The API returned an unexpected job health response.');
  }

  return {
    checkedAt: data.checkedAt || null,
    job: normalizeIds(data.job),
    locks: data.locks.filter((entry) => entry && typeof entry === 'object').map(normalizeIds),
  };
}
