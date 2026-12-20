// Server-side notification outbox operations for the admin BFF routes.
//
// The API mounts these routes at /v1/admin/notification-outbox. Every response
// is wrapped in `{ status: 'success', ... }`:
//   list   -> { notifications: { results, summary, page, limit, totalPages, totalResults } }
//   detail -> { notification }
//   retry  -> { notification }
// Every wrapper validates ids and inputs locally, forwards only filters the API
// understands, attaches a fresh Idempotency-Key to the retry POST and unwraps
// the success envelope strictly.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  NOTIFICATION_STATUSES,
  buildNotificationListQuery,
  isNotificationId,
  normalizeNotification,
  normalizeNotificationSummary,
  validateNotificationListQuery,
  validateNotificationRetryInput,
} from './notification-outbox.js';

export const NOTIFICATION_OUTBOX_API = '/v1/admin/notification-outbox';

const UNEXPECTED = Object.freeze({
  list: 'The API returned an unexpected notification list response.',
  detail: 'The API returned an unexpected notification detail response.',
  retry: 'The API returned an unexpected notification retry response.',
});

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function invalidNotificationId() {
  return new AdminBffError(
    'Invalid notification id',
    400,
    'VALIDATION_ERROR',
    { notificationId: 'Invalid notification id' }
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

function notificationEntity(data, message) {
  const raw = data?.notification;

  if (!isPlainObject(raw)) throw new AdminBffError(message, 502);

  const notification = normalizeNotification(raw);

  if (!notification.id) throw new AdminBffError(message, 502);

  return notification;
}

function summaryEntity(raw, message) {
  if (!isPlainObject(raw)) throw new AdminBffError(message, 502);

  for (const [status, count] of Object.entries(raw)) {
    if (!NOTIFICATION_STATUSES.includes(status)) continue;
    if (count === null || count === undefined || count === '') {
      throw new AdminBffError(message, 502);
    }

    const number = Number(count);

    if (!Number.isFinite(number) || number < 0) {
      throw new AdminBffError(message, 502);
    }
  }

  return normalizeNotificationSummary(raw);
}

export async function listAdminNotifications(session, input = {}) {
  const validation = validateNotificationListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit } = validation.value;
  const data = await callAdminApi(
    session,
    `${NOTIFICATION_OUTBOX_API}?${buildNotificationListQuery(
      validation.value
    )}`
  );
  const message = UNEXPECTED.list;
  const payload = assertSuccessEnvelope(data, message);
  const pageData = payload.notifications;

  if (
    !isPlainObject(pageData) ||
    !Array.isArray(pageData.results) ||
    pageData.results.some((entry) => !isPlainObject(entry))
  ) {
    throw new AdminBffError(message, 502);
  }

  const notifications = pageData.results.map((entry) => {
    const notification = normalizeNotification(entry);

    if (!notification.id) throw new AdminBffError(message, 502);

    return notification;
  });

  return {
    notifications,
    summary: summaryEntity(pageData.summary, message),
    page: Math.max(1, Number(pageData.page) || page),
    limit: Math.max(1, Number(pageData.limit) || limit),
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminNotification(session, notificationId) {
  if (!isNotificationId(notificationId)) throw invalidNotificationId();

  const data = await callAdminApi(
    session,
    `${NOTIFICATION_OUTBOX_API}/${notificationId}`
  );
  const message = UNEXPECTED.detail;

  return notificationEntity(assertSuccessEnvelope(data, message), message);
}

export async function retryAdminNotification(
  session,
  notificationId,
  input = {}
) {
  if (!isNotificationId(notificationId)) throw invalidNotificationId();

  const validation = validateNotificationRetryInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${NOTIFICATION_OUTBOX_API}/${notificationId}/retry`,
    {
      method: 'POST',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );
  const message = UNEXPECTED.retry;

  return notificationEntity(assertSuccessEnvelope(data, message), message);
}
