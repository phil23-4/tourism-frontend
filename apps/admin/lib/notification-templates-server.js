// Server-side notification-template operations for the admin BFF routes.
//
// The API owns template persistence, versioning, publishing, previewing and
// resend enqueueing. These wrappers validate ids and inputs locally, forward
// only fields the API understands, attach an Idempotency-Key to every
// state-changing call, and unwrap the API's `{ status: 'success', ... }`
// envelopes defensively.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  buildNotificationTemplateListQuery,
  isNotificationTemplateId,
  normalizeNotificationTemplate,
  normalizeNotificationTemplatePreview,
  normalizeQueuedNotification,
  validateNotificationTemplateForm,
  validateNotificationTemplateListQuery,
  validateNotificationTemplatePreview,
  validateNotificationTemplateResend,
  validateNotificationTemplateUpdate,
} from './notification-templates.js';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function invalidTemplateId() {
  return new AdminBffError(
    'Invalid notification template id',
    400,
    'VALIDATION_ERROR',
    { templateId: 'Invalid notification template id' }
  );
}

function assertSuccessEnvelope(data, message) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AdminBffError(message, 502);
  }

  if (data.status !== 'success') {
    throw new AdminBffError(message, 502);
  }

  return data;
}

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function templateEntity(data, message) {
  const payload = assertSuccessEnvelope(data, message);

  if (!isRecord(payload.template)) {
    throw new AdminBffError(message, 502);
  }

  return normalizeNotificationTemplate(payload.template);
}

const TEMPLATE_HEADERS = () => ({ 'Idempotency-Key': randomUUID() });

export async function listAdminNotificationTemplates(session, input = {}) {
  const validation = validateNotificationTemplateListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit } = validation.value;
  const data = await callAdminApi(
    session,
    `/v1/admin/notification-templates?${buildNotificationTemplateListQuery(
      validation.value
    )}`
  );
  const message =
    'The API returned an unexpected notification template list response.';
  const payload = assertSuccessEnvelope(data, message);
  const pageData = payload.templates;

  if (
    !isRecord(pageData) ||
    !Array.isArray(pageData.results) ||
    pageData.results.some((entry) => !isRecord(entry))
  ) {
    throw new AdminBffError(message, 502);
  }

  return {
    templates: pageData.results.map((entry) =>
      normalizeNotificationTemplate(entry)
    ),
    page: Math.max(1, Number(pageData.page) || page),
    limit: Math.max(1, Number(pageData.limit) || limit),
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminNotificationTemplate(session, templateId) {
  if (!isNotificationTemplateId(templateId)) throw invalidTemplateId();

  const data = await callAdminApi(
    session,
    `/v1/admin/notification-templates/${templateId}`
  );

  return templateEntity(
    data,
    'The API returned an unexpected notification template response.'
  );
}

export async function createAdminNotificationTemplate(session, input = {}) {
  const validation = validateNotificationTemplateForm(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    '/v1/admin/notification-templates',
    {
      method: 'POST',
      body: validation.value,
      headers: TEMPLATE_HEADERS(),
    }
  );

  return templateEntity(
    data,
    'The API returned an unexpected notification template response.'
  );
}

export async function updateAdminNotificationTemplate(
  session,
  templateId,
  input = {}
) {
  if (!isNotificationTemplateId(templateId)) throw invalidTemplateId();

  const validation = validateNotificationTemplateUpdate(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `/v1/admin/notification-templates/${templateId}`,
    {
      method: 'PATCH',
      body: validation.value,
      headers: TEMPLATE_HEADERS(),
    }
  );

  return templateEntity(
    data,
    'The API returned an unexpected notification template response.'
  );
}

export async function publishAdminNotificationTemplate(session, templateId) {
  if (!isNotificationTemplateId(templateId)) throw invalidTemplateId();

  const data = await callAdminApi(
    session,
    `/v1/admin/notification-templates/${templateId}/publish`,
    {
      method: 'POST',
      headers: TEMPLATE_HEADERS(),
    }
  );

  return templateEntity(
    data,
    'The API returned an unexpected notification template response.'
  );
}

export async function archiveAdminNotificationTemplate(session, templateId) {
  if (!isNotificationTemplateId(templateId)) throw invalidTemplateId();

  const data = await callAdminApi(
    session,
    `/v1/admin/notification-templates/${templateId}/archive`,
    {
      method: 'POST',
      headers: TEMPLATE_HEADERS(),
    }
  );

  return templateEntity(
    data,
    'The API returned an unexpected notification template response.'
  );
}

export async function previewAdminNotificationTemplate(
  session,
  templateId,
  input = {}
) {
  if (!isNotificationTemplateId(templateId)) throw invalidTemplateId();

  const validation = validateNotificationTemplatePreview(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `/v1/admin/notification-templates/${templateId}/preview`,
    {
      method: 'POST',
      body: validation.value,
    }
  );
  const message =
    'The API returned an unexpected notification template preview response.';
  const payload = assertSuccessEnvelope(data, message);

  if (!isRecord(payload.preview)) {
    throw new AdminBffError(message, 502);
  }

  return normalizeNotificationTemplatePreview(payload.preview);
}

export async function resendAdminNotificationTemplate(
  session,
  templateId,
  input = {}
) {
  if (!isNotificationTemplateId(templateId)) throw invalidTemplateId();

  const validation = validateNotificationTemplateResend(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `/v1/admin/notification-templates/${templateId}/resend`,
    {
      method: 'POST',
      body: validation.value,
      headers: TEMPLATE_HEADERS(),
    }
  );
  const message =
    'The API returned an unexpected notification resend response.';
  const payload = assertSuccessEnvelope(data, message);

  if (!isRecord(payload.notification)) {
    throw new AdminBffError(message, 502);
  }

  return normalizeQueuedNotification(payload.notification);
}
