// Server-side announcement operations for the admin BFF routes.
//
// The API mounts these routes at /v1/admin/announcements. Every response is
// wrapped in `{ status: 'success', ... }`:
//   list          -> { announcements: { results, page, limit, totalPages, totalResults } }
//   detail        -> { announcement }
//   create/update -> { announcement }
//   preview       -> { preview: { announcement, estimatedRecipients, sampleRecipients, rendered } }
//   send          -> { announcement } (202; status becomes scheduled, never sent)
//   cancel        -> { announcement }
//
// Every wrapper validates ids and inputs locally before calling the API,
// forwards only the fields the API understands, attaches a fresh
// Idempotency-Key to each state-changing call, unwraps the success envelope
// strictly and normalises the result. All announcement routes (reads too)
// require the granular `announcements.manage` permission, which the API
// enforces on every request.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  buildAnnouncementListQuery,
  isAnnouncementId,
  normalizeAnnouncement,
  normalizeAnnouncementPreview,
  validateAnnouncementInput,
  validateAnnouncementListQuery,
  validateAnnouncementUpdate,
  validateSendAnnouncementInput,
} from './announcements-admin.js';

export const ANNOUNCEMENTS_API = '/v1/admin/announcements';

const UNEXPECTED = Object.freeze({
  list: 'The API returned an unexpected announcement list response.',
  detail: 'The API returned an unexpected announcement response.',
  preview: 'The API returned an unexpected announcement preview response.',
});

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function invalidAnnouncementId() {
  return new AdminBffError(
    'Invalid announcement id',
    400,
    'VALIDATION_ERROR',
    { announcementId: 'Invalid announcement id' }
  );
}

function assertSuccessEnvelope(data, message) {
  if (!isPlainObject(data) || data.status !== 'success') {
    throw new AdminBffError(message, 502);
  }

  return data;
}

function announcementEntity(data, message) {
  const payload = assertSuccessEnvelope(data, message);
  const raw = payload.announcement;

  if (!isPlainObject(raw)) throw new AdminBffError(message, 502);

  const announcement = normalizeAnnouncement(raw);

  if (!announcement.id) throw new AdminBffError(message, 502);

  return announcement;
}

function previewEntity(data) {
  const message = UNEXPECTED.preview;
  const payload = assertSuccessEnvelope(data, message);
  const raw = payload.preview;

  if (!isPlainObject(raw)) throw new AdminBffError(message, 502);
  if (!isPlainObject(raw.announcement)) {
    throw new AdminBffError(message, 502);
  }

  const announcement = normalizeAnnouncement(raw.announcement);

  if (!announcement.id) throw new AdminBffError(message, 502);
  if (
    typeof raw.estimatedRecipients !== 'number' ||
    !Number.isFinite(raw.estimatedRecipients) ||
    raw.estimatedRecipients < 0
  ) {
    throw new AdminBffError(message, 502);
  }
  if (
    !Array.isArray(raw.sampleRecipients) ||
    raw.sampleRecipients.some((entry) => !isPlainObject(entry))
  ) {
    throw new AdminBffError(message, 502);
  }
  if (!isPlainObject(raw.rendered)) {
    throw new AdminBffError(message, 502);
  }
  if (
    raw.rendered.subject !== null &&
    raw.rendered.subject !== undefined &&
    typeof raw.rendered.subject !== 'string'
  ) {
    throw new AdminBffError(message, 502);
  }
  if (typeof raw.rendered.text !== 'string') {
    throw new AdminBffError(message, 502);
  }
  if (
    raw.rendered.html !== null &&
    raw.rendered.html !== undefined &&
    typeof raw.rendered.html !== 'string'
  ) {
    throw new AdminBffError(message, 502);
  }

  return normalizeAnnouncementPreview(raw);
}

export async function listAdminAnnouncements(session, input = {}) {
  const validation = validateAnnouncementListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit } = validation.value;
  const data = await callAdminApi(
    session,
    `${ANNOUNCEMENTS_API}?${buildAnnouncementListQuery(validation.value)}`
  );
  const message = UNEXPECTED.list;
  const payload = assertSuccessEnvelope(data, message);
  const pageData = payload.announcements;

  if (!isPlainObject(pageData) || !Array.isArray(pageData.results)) {
    throw new AdminBffError(message, 502);
  }

  const announcements = pageData.results.map((entry) => {
    if (!isPlainObject(entry)) throw new AdminBffError(message, 502);

    const announcement = normalizeAnnouncement(entry);

    if (!announcement.id) throw new AdminBffError(message, 502);

    return announcement;
  });

  return {
    announcements,
    page: Math.max(1, Number(pageData.page) || page),
    limit: Math.max(1, Number(pageData.limit) || limit),
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminAnnouncement(session, announcementId) {
  if (!isAnnouncementId(announcementId)) throw invalidAnnouncementId();

  const data = await callAdminApi(
    session,
    `${ANNOUNCEMENTS_API}/${announcementId.trim()}`
  );

  return announcementEntity(data, UNEXPECTED.detail);
}

export async function createAdminAnnouncement(session, input = {}) {
  const validation = validateAnnouncementInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, ANNOUNCEMENTS_API, {
    method: 'POST',
    body: validation.value,
    headers: { 'Idempotency-Key': randomUUID() },
  });

  return announcementEntity(data, UNEXPECTED.detail);
}

export async function updateAdminAnnouncement(
  session,
  announcementId,
  input = {}
) {
  if (!isAnnouncementId(announcementId)) throw invalidAnnouncementId();

  const validation = validateAnnouncementUpdate(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `${ANNOUNCEMENTS_API}/${announcementId.trim()}`,
    {
      method: 'PATCH',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return announcementEntity(data, UNEXPECTED.detail);
}

export async function previewAdminAnnouncement(session, announcementId) {
  if (!isAnnouncementId(announcementId)) throw invalidAnnouncementId();

  const data = await callAdminApi(
    session,
    `${ANNOUNCEMENTS_API}/${announcementId.trim()}/preview`
  );

  return previewEntity(data);
}

export async function sendAdminAnnouncement(
  session,
  announcementId,
  input = {}
) {
  if (!isAnnouncementId(announcementId)) throw invalidAnnouncementId();

  const validation = validateSendAnnouncementInput(input);

  if (!validation.valid) {
    // The API reports a missing confirmation with its own error code. Keep
    // that contract when the checkbox is the only problem.
    if (validation.errors.confirm && !validation.errors.scheduledAt) {
      throw new AdminBffError(
        validation.errors.confirm,
        400,
        'ANNOUNCEMENT_CONFIRM_REQUIRED',
        validation.errors
      );
    }

    throw validationError(validation.errors);
  }

  const data = await callAdminApi(
    session,
    `${ANNOUNCEMENTS_API}/${announcementId.trim()}/send`,
    {
      method: 'POST',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return announcementEntity(data, UNEXPECTED.detail);
}

export async function cancelAdminAnnouncement(session, announcementId) {
  if (!isAnnouncementId(announcementId)) throw invalidAnnouncementId();

  const data = await callAdminApi(
    session,
    `${ANNOUNCEMENTS_API}/${announcementId.trim()}/cancel`,
    {
      method: 'POST',
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return announcementEntity(data, UNEXPECTED.detail);
}
