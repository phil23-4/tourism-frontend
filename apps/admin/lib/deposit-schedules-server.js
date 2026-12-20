// Server-side admin operations for deposit schedules.
//
// Every schedule endpoint is guarded by the legacy `managePayments` right on
// the API. This module validates operator input, calls the API under the
// signed-in admin session and verifies the `{ schedule }` / `{ schedules }`
// envelopes before handing data back to the BFF route.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  normalizeDepositSchedule,
  validateDepositScheduleCreateInput,
  validateDepositScheduleListQuery,
} from './deposit-schedules.js';
import { isObjectId } from './finance.js';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function scheduleEntity(data) {
  const schedule = data?.schedule;

  if (!schedule || typeof schedule !== 'object' || Array.isArray(schedule)) {
    throw new AdminBffError(
      'The API returned an unexpected deposit schedule response.',
      502
    );
  }

  return normalizeDepositSchedule(schedule);
}

function schedulePage(pageData, fallback) {
  if (!pageData || !Array.isArray(pageData.results)) {
    throw new AdminBffError(
      'The API returned an unexpected deposit schedule list response.',
      502
    );
  }

  return {
    schedules: pageData.results.map(normalizeDepositSchedule),
    page: Number(pageData.page) || fallback.page,
    limit: Number(pageData.limit) || fallback.limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function listAdminDepositSchedules(session, input = {}) {
  const validation = validateDepositScheduleListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { status, booking, dueBefore, page, limit } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (status) params.set('status', status);
  if (booking) params.set('booking', booking);
  if (dueBefore) params.set('dueBefore', dueBefore);

  const data = await callAdminApi(
    session,
    `/v1/admin/deposit-schedules?${params.toString()}`
  );

  return schedulePage(data?.schedules, { page, limit });
}

export async function getAdminDepositSchedule(session, scheduleId) {
  if (!isObjectId(scheduleId)) {
    throw new AdminBffError('Invalid deposit schedule id', 400, 'INVALID_ID');
  }

  const data = await callAdminApi(
    session,
    `/v1/admin/deposit-schedules/${scheduleId}`
  );

  return scheduleEntity(data);
}

export async function createAdminDepositSchedule(session, input = {}) {
  const validation = validateDepositScheduleCreateInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, '/v1/admin/deposit-schedules', {
    method: 'POST',
    body: validation.value,
    headers: { 'Idempotency-Key': randomUUID() },
  });

  return scheduleEntity(data);
}
