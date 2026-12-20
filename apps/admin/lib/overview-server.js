// Server-side overview and admin notification operations.

import { AdminBffError, callAdminApi } from './admin-bff.js';
import { validateNotificationsListQuery } from './overview.js';
import {
  enrichAuditActors,
  normalizeIds,
} from './recovery-server.js';

function validationError(errors) {
  return new AdminBffError(
    Object.values(errors || {})[0] || 'Check the request and try again.',
    400,
    'VALIDATION_ERROR',
    errors
  );
}

export async function getAdminSummary(session) {
  const data = await callAdminApi(session, '/v1/admin/summary');
  const summary = data?.summary;

  if (!summary || typeof summary !== 'object') {
    throw new AdminBffError(
      'The API returned an unexpected overview response.',
      502
    );
  }

  const normalized = normalizeIds(summary);

  return {
    ...normalized,
    recentActivity: Array.isArray(normalized.recentActivity)
      ? normalized.recentActivity
      : [],
  };
}

export async function listAdminNotifications(session, input = {}) {
  const validation = validateNotificationsListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  const data = await callAdminApi(
    session,
    `/v1/admin/notifications?${params.toString()}`
  );
  const pageData = data?.notifications;

  if (!pageData || !Array.isArray(pageData.results)) {
    throw new AdminBffError(
      'The API returned an unexpected admin notification response.',
      502
    );
  }

  const events = pageData.results.map(normalizeIds);

  return {
    notifications: await enrichAuditActors(session, events),
    page: Number(pageData.page) || page,
    limit: Number(pageData.limit) || limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminOperationalOverview(session) {
  const data = await callAdminApi(session, '/v1/admin/overview');
  const overview = data?.overview;

  if (
    !overview ||
    typeof overview !== 'object' ||
    !overview.counters ||
    typeof overview.counters !== 'object' ||
    Array.isArray(overview.counters)
  ) {
    throw new AdminBffError(
      'The API returned an unexpected operational overview response.',
      502
    );
  }

  return {
    generatedAt:
      typeof overview.generatedAt === 'string' ? overview.generatedAt : null,
    counters: normalizeIds(overview.counters),
  };
}
