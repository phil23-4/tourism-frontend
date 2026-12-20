// Notification-template helpers shared by the admin BFF and browser UI.
//
// The API owns template persistence, version numbers, publishing and the
// immutability rules for published/archived versions. These helpers mirror the
// API's validation rules, translate form values into request payloads, and
// present template state consistently across the admin.

import { formatFinanceDateTime } from './finance.js';

export const NOTIFICATION_TEMPLATE_PAGE_SIZE = 25;
export const NOTIFICATION_TEMPLATE_MAX_PAGE_SIZE = 100;

export const NOTIFICATION_TEMPLATE_CHANNELS = Object.freeze([
  'email',
  'sms',
  'whatsapp',
]);

export const NOTIFICATION_TEMPLATE_CHANNEL_LABELS = Object.freeze({
  email: 'Email',
  sms: 'SMS',
  whatsapp: 'WhatsApp',
});

export const NOTIFICATION_TEMPLATE_STATUSES = Object.freeze([
  'draft',
  'published',
  'archived',
]);

export const NOTIFICATION_TEMPLATE_STATUS_LABELS = Object.freeze({
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
});

export const NOTIFICATION_TEMPLATE_STATUS_TONES = Object.freeze({
  draft: 'warning',
  published: 'positive',
  archived: 'neutral',
});

// These patterns, lengths and defaults mirror
// api-tourism/src/validations/notificationTemplate.validation.js
export const NOTIFICATION_TEMPLATE_KEY_PATTERN =
  /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,119}$/;
export const NOTIFICATION_TEMPLATE_LOCALE_PATTERN =
  /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/;
export const NOTIFICATION_TEMPLATE_VARIABLE_PATTERN = /^[a-zA-Z0-9_.]+$/;
export const NOTIFICATION_TEMPLATE_OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
export const NOTIFICATION_TEMPLATE_EMAIL_PATTERN =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const NOTIFICATION_TEMPLATE_KEY_MAX_LENGTH = 120;
export const NOTIFICATION_TEMPLATE_LOCALE_MAX_LENGTH = 20;
export const NOTIFICATION_TEMPLATE_SUBJECT_MAX_LENGTH = 300;
export const NOTIFICATION_TEMPLATE_TEXT_MAX_LENGTH = 50000;
export const NOTIFICATION_TEMPLATE_HTML_MAX_LENGTH = 200000;
export const NOTIFICATION_TEMPLATE_VARIABLE_MAX_LENGTH = 100;
export const NOTIFICATION_TEMPLATE_RECIPIENT_MIN_LENGTH = 3;
export const NOTIFICATION_TEMPLATE_RECIPIENT_MAX_LENGTH = 254;

export const EMPTY_NOTIFICATION_TEMPLATE_FORM = Object.freeze({
  key: '',
  channel: 'email',
  locale: 'en',
  subject: '',
  text: '',
  html: '',
  variables: '',
});

export const DEFAULT_TEMPLATE_PAYLOAD = Object.freeze({
  customerName: 'traveller',
  subject: 'Hello',
  bookingReference: 'VZ-2026-0001',
});

export const SAMPLE_TEMPLATE_PAYLOAD_TEXT = JSON.stringify(
  DEFAULT_TEMPLATE_PAYLOAD
);

const TEMPLATE_ERROR_MESSAGES = Object.freeze({
  NOTIFICATION_TEMPLATE_NOT_FOUND:
    'That notification template no longer exists. Reload the list and try again.',
  NOTIFICATION_TEMPLATE_IMMUTABLE:
    'Only draft templates can be edited. Published and archived versions are read-only.',
  NOTIFICATION_TEMPLATE_NOT_PUBLISHABLE:
    'Only draft templates can be published. Archived versions are read-only.',
  NOTIFICATION_TEMPLATE_INVALID:
    'Check the template content before trying again. Email templates need a subject before they can be published.',
  TEMPLATE_VERSION_CONFLICT:
    'Another draft was created for this template at the same time. Reload and try again.',
  NOTIFICATION_TEMPLATE_NOT_PUBLISHED:
    'Only a published template can be resent. Publish a draft before sending it.',
  TEMPLATE_RECIPIENT_INVALID:
    'That recipient is not valid for this channel. Enter a valid email address for email templates.',
  VALIDATION_ERROR: 'Check the highlighted fields and try again.',
  PERMISSION_DENIED:
    'You do not have permission to manage notification templates.',
  IDEMPOTENCY_KEY_REUSED:
    'That change was already submitted with a different request. Reload and try again.',
  IDEMPOTENCY_IN_PROGRESS:
    'That change is still being saved. Wait a moment and try again.',
  IDEMPOTENCY_KEY_INVALID:
    'The request could not be safely retried. Reload and try again.',
});

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isBlank(value) {
  return value === undefined || value === null || value === '';
}

function trimmedText(value) {
  if (value === undefined || value === null) return '';
  return typeof value === 'string' ? value.trim() : String(value).trim();
}

function parseInteger(value) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) ? value : NaN;
  }

  if (typeof value !== 'string') return NaN;

  const text = value.trim();

  if (!/^-?\d+$/.test(text)) return NaN;

  const number = Number(text);

  return Number.isSafeInteger(number) ? number : NaN;
}

function entityId(value) {
  if (!value) return '';

  if (typeof value === 'string') return value.trim();

  if (typeof value === 'object') {
    const id = value.id ?? value._id ?? value;

    if (typeof id === 'string') return id.trim();

    if (id && typeof id.toString === 'function') {
      const text = id.toString();

      return text === '[object Object]' ? '' : text.trim();
    }
  }

  return '';
}

function dateText(value) {
  if (!value) return null;

  if (typeof value === 'string') return value;

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }

  return null;
}

export function isNotificationTemplateId(value) {
  return (
    typeof value === 'string' &&
    NOTIFICATION_TEMPLATE_OBJECT_ID_PATTERN.test(value)
  );
}

export function notificationTemplateStatusLabel(status) {
  return NOTIFICATION_TEMPLATE_STATUS_LABELS[status] || 'Draft';
}

export function notificationTemplateChannelLabel(channel) {
  return NOTIFICATION_TEMPLATE_CHANNEL_LABELS[channel] || channel || 'Unknown';
}

export function notificationTemplateErrorMessage(errorCode, fallback) {
  if (errorCode === 'NOTIFICATION_TEMPLATE_INVALID' && fallback) {
    return fallback;
  }

  return (
    TEMPLATE_ERROR_MESSAGES[errorCode] ||
    fallback ||
    'We could not complete that notification-template change. Please try again.'
  );
}

export function formatNotificationTemplateDateTime(value) {
  return formatFinanceDateTime(value) || '—';
}

// Parse the comma/newline separated variable list used by the form. Duplicate
// tokens are rejected (rather than silently removed) so the operator knows the
// list will be stored exactly as typed. The API also enforces uniqueness.
export function parseTemplateVariables(value) {
  if (value === undefined || value === null || value === '') {
    return { variables: [], error: '' };
  }

  let raw;

  if (Array.isArray(value)) {
    if (value.some((entry) => typeof entry !== 'string')) {
      return {
        variables: [],
        error: 'Enter variables as a comma-separated list of names.',
      };
    }

    raw = value.map((entry) => entry.trim()).filter(Boolean);
  } else if (typeof value === 'string') {
    raw = value
      .split(/[,\n]+/)
      .map((entry) => entry.trim())
      .filter(Boolean);
  } else {
    return {
      variables: [],
      error: 'Enter variables as a comma-separated list of names.',
    };
  }

  const seen = new Set();

  for (const variable of raw) {
    if (variable.length > NOTIFICATION_TEMPLATE_VARIABLE_MAX_LENGTH) {
      return {
        variables: [],
        error: `Variable names must be ${NOTIFICATION_TEMPLATE_VARIABLE_MAX_LENGTH} characters or fewer.`,
      };
    }

    if (!NOTIFICATION_TEMPLATE_VARIABLE_PATTERN.test(variable)) {
      return {
        variables: [],
        error: `“${variable}” is not a valid variable name. Use letters, numbers, underscores and dots only (for example customerName or booking.reference).`,
      };
    }

    if (seen.has(variable)) {
      return {
        variables: [],
        error: `Remove the duplicate variable “${variable}”.`,
      };
    }

    seen.add(variable);
  }

  return { variables: raw, error: '' };
}

function validateKeyField(raw, errors, value) {
  if (typeof raw !== 'string') {
    errors.key = 'Enter a template key.';
    return;
  }

  const key = raw.trim();

  if (!key) {
    errors.key = 'Enter a template key.';
    return;
  }

  if (!NOTIFICATION_TEMPLATE_KEY_PATTERN.test(key)) {
    errors.key =
      'Use 1–120 letters, numbers, dots, underscores or hyphens, starting with a letter or number.';
    return;
  }

  value.key = key;
}

function validateChannelField(raw, errors, value) {
  if (!NOTIFICATION_TEMPLATE_CHANNELS.includes(raw)) {
    errors.channel = 'Choose email, SMS or WhatsApp.';
    return;
  }

  value.channel = raw;
}

function validateLocaleField(raw, errors, value) {
  const locale = trimmedText(raw) || 'en';

  if (
    locale.length > NOTIFICATION_TEMPLATE_LOCALE_MAX_LENGTH ||
    !NOTIFICATION_TEMPLATE_LOCALE_PATTERN.test(locale)
  ) {
    errors.locale =
      'Use a 2–3 letter language code with an optional region, such as en, sn or pt-BR.';
    return;
  }

  value.locale = locale;
}

function validateSubjectField(raw, errors, value) {
  if (raw === undefined || raw === null) {
    value.subject = null;
    return;
  }

  if (typeof raw !== 'string') {
    errors.subject = 'Enter the subject as text.';
    return;
  }

  const subject = raw.trim();

  if (subject.length > NOTIFICATION_TEMPLATE_SUBJECT_MAX_LENGTH) {
    errors.subject = `Keep the subject to ${NOTIFICATION_TEMPLATE_SUBJECT_MAX_LENGTH} characters or fewer.`;
    return;
  }

  value.subject = subject || null;
}

function validateTextField(raw, errors, value) {
  if (typeof raw !== 'string') {
    errors.text = 'Enter the message text.';
    return;
  }

  if (!raw.trim()) {
    errors.text = 'Enter the message text.';
    return;
  }

  if (raw.length > NOTIFICATION_TEMPLATE_TEXT_MAX_LENGTH) {
    errors.text = `Keep the text to ${NOTIFICATION_TEMPLATE_TEXT_MAX_LENGTH.toLocaleString(
      'en-US'
    )} characters or fewer.`;
    return;
  }

  value.text = raw;
}

function validateHtmlField(raw, errors, value) {
  if (raw === undefined || raw === null) {
    value.html = null;
    return;
  }

  if (typeof raw !== 'string') {
    errors.html = 'Enter the HTML body as text.';
    return;
  }

  if (raw.length > NOTIFICATION_TEMPLATE_HTML_MAX_LENGTH) {
    errors.html = `Keep the HTML body to ${NOTIFICATION_TEMPLATE_HTML_MAX_LENGTH.toLocaleString(
      'en-US'
    )} characters or fewer.`;
    return;
  }

  value.html = raw.trim() ? raw : null;
}

function validateVariablesField(raw, errors, value) {
  const parsed = parseTemplateVariables(raw);

  if (parsed.error) {
    errors.variables = parsed.error;
    return;
  }

  value.variables = parsed.variables;
}

// Validate the create form and build the POST body. Passing the result through
// `value` guarantees only fields the API accepts are ever forwarded.
export function validateNotificationTemplateForm(input = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};
  const value = {};

  validateKeyField(source.key, errors, value);
  validateChannelField(source.channel, errors, value);
  validateLocaleField(source.locale, errors, value);
  validateSubjectField(source.subject, errors, value);
  validateTextField(source.text, errors, value);
  validateHtmlField(source.html, errors, value);
  validateVariablesField(source.variables, errors, value);

  return { valid: Object.keys(errors).length === 0, errors, value };
}

// Validate a partial PATCH body. Only fields present on the input are sent;
// key, channel, locale and version are never editable through PATCH.
export function validateNotificationTemplateUpdate(input = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};
  const value = {};
  const has = (field) =>
    Object.prototype.hasOwnProperty.call(source, field) &&
    source[field] !== undefined;

  if (has('subject')) validateSubjectField(source.subject, errors, value);
  if (has('text')) validateTextField(source.text, errors, value);
  if (has('html')) validateHtmlField(source.html, errors, value);
  if (has('variables')) validateVariablesField(source.variables, errors, value);

  if (Object.keys(value).length === 0 && Object.keys(errors).length === 0) {
    errors._form = 'Choose at least one field to update.';
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

// Convert a stored template back into the string values used by the form.
export function notificationTemplateToFormValues(template) {
  const source = isPlainObject(template) ? template : {};
  const stringValue = (value) =>
    value === null || value === undefined ? '' : String(value);

  return {
    key: typeof source.key === 'string' ? source.key : '',
    channel: NOTIFICATION_TEMPLATE_CHANNELS.includes(source.channel)
      ? source.channel
      : 'email',
    locale: typeof source.locale === 'string' ? source.locale : 'en',
    subject: stringValue(source.subject),
    text: stringValue(source.text),
    html: stringValue(source.html),
    variables: Array.isArray(source.variables)
      ? source.variables.filter((entry) => typeof entry === 'string').join(', ')
      : '',
  };
}

export function validateNotificationTemplateListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = {
    key: firstQueryValue(input?.key),
    channel: firstQueryValue(input?.channel),
    locale: firstQueryValue(input?.locale),
    status: firstQueryValue(input?.status),
    page: firstQueryValue(input?.page),
    limit: firstQueryValue(input?.limit),
  };

  const key = trimmedText(raw.key);

  if (key) {
    if (key.length > NOTIFICATION_TEMPLATE_KEY_MAX_LENGTH) {
      errors.key = `Search for ${NOTIFICATION_TEMPLATE_KEY_MAX_LENGTH} characters or fewer.`;
    } else {
      value.key = key;
    }
  }

  if (!isBlank(raw.channel)) {
    if (NOTIFICATION_TEMPLATE_CHANNELS.includes(raw.channel)) {
      value.channel = raw.channel;
    } else {
      errors.channel = 'Choose email, SMS or WhatsApp.';
    }
  }

  const locale = trimmedText(raw.locale);

  if (locale) {
    if (locale.length > NOTIFICATION_TEMPLATE_LOCALE_MAX_LENGTH) {
      errors.locale = `Search for a locale of ${NOTIFICATION_TEMPLATE_LOCALE_MAX_LENGTH} characters or fewer.`;
    } else {
      value.locale = locale;
    }
  }

  if (!isBlank(raw.status)) {
    if (NOTIFICATION_TEMPLATE_STATUSES.includes(raw.status)) {
      value.status = raw.status;
    } else {
      errors.status = 'Choose draft, published or archived.';
    }
  }

  const page = isBlank(raw.page) ? 1 : parseInteger(raw.page);
  const limit = isBlank(raw.limit)
    ? NOTIFICATION_TEMPLATE_PAGE_SIZE
    : parseInteger(raw.limit);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page.';
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > NOTIFICATION_TEMPLATE_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${NOTIFICATION_TEMPLATE_MAX_PAGE_SIZE} items per page.`;
  }

  if (!errors.page) value.page = page;
  if (!errors.limit) value.limit = limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

// Build the query string sent to /v1/admin/notification-templates from a
// validated list-query value. `key` is an exact-match filter on the API.
export function buildNotificationTemplateListQuery(value = {}) {
  const params = new URLSearchParams();
  const page = Number(value.page) || 1;
  const limit = Number(value.limit) || NOTIFICATION_TEMPLATE_PAGE_SIZE;

  params.set('page', String(page));
  params.set('limit', String(limit));

  if (value.key) params.set('key', String(value.key));
  if (value.channel) params.set('channel', String(value.channel));
  if (value.locale) params.set('locale', String(value.locale));
  if (value.status) params.set('status', String(value.status));

  return params.toString();
}

function validatePayloadField(raw, errors, value) {
  if (raw === undefined || raw === null) {
    value.payload = {};
    return;
  }

  if (!isPlainObject(raw)) {
    errors.payload = 'Payload must be a JSON object.';
    return;
  }

  value.payload = raw;
}

export function validateNotificationTemplatePreview(input = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};
  const value = {};

  validatePayloadField(source.payload, errors, value);

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateNotificationTemplateResend(input = {}, options = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};
  const value = {};
  const recipient =
    typeof source.recipient === 'string' ? source.recipient.trim() : '';

  if (typeof source.recipient !== 'string' || !recipient) {
    errors.recipient = 'Enter the recipient.';
  } else if (
    recipient.length < NOTIFICATION_TEMPLATE_RECIPIENT_MIN_LENGTH ||
    recipient.length > NOTIFICATION_TEMPLATE_RECIPIENT_MAX_LENGTH
  ) {
    errors.recipient = `The recipient must be between ${NOTIFICATION_TEMPLATE_RECIPIENT_MIN_LENGTH} and ${NOTIFICATION_TEMPLATE_RECIPIENT_MAX_LENGTH} characters.`;
  } else if (
    options.channel === 'email' &&
    !NOTIFICATION_TEMPLATE_EMAIL_PATTERN.test(recipient)
  ) {
    errors.recipient = 'Enter a valid email address for the recipient.';
  } else {
    value.recipient = recipient;
  }

  validatePayloadField(source.payload, errors, value);

  return { valid: Object.keys(errors).length === 0, errors, value };
}

// Parse the payload JSON textarea. Empty text (or a missing value) is the
// API's default `{}`; any parsed value must be a plain object, never an array.
export function parseTemplatePayload(value) {
  if (value === undefined || value === null) {
    return { valid: true, errors: {}, value: {} };
  }

  let parsed = value;

  if (typeof value === 'string') {
    const text = value.trim();

    if (!text) return { valid: true, errors: {}, value: {} };

    try {
      parsed = JSON.parse(text);
    } catch {
      return {
        valid: false,
        errors: { payload: 'Payload is not valid JSON. Fix the JSON syntax and try again.' },
        value: {},
      };
    }
  }

  if (!isPlainObject(parsed)) {
    return {
      valid: false,
      errors: { payload: 'Payload must be a JSON object with named fields.' },
      value: {},
    };
  }

  return { valid: true, errors: {}, value: parsed };
}

// Normalise either a serialized API model (`id`) or a raw Mongoose document
// (`_id`). createdAt/updatedAt may be absent because the API's toJSON plugin
// strips them from newly-mutated entities, so they are always optional.
export function normalizeNotificationTemplate(raw) {
  const source = isPlainObject(raw) ? raw : {};
  const version = Number(source.version);
  const variables = Array.isArray(source.variables)
    ? [
        ...new Set(
          source.variables
            .filter((entry) => typeof entry === 'string')
            .map((entry) => entry.trim())
            .filter(Boolean)
        ),
      ]
    : [];

  return {
    id: entityId(source),
    key: typeof source.key === 'string' ? source.key : '',
    channel: NOTIFICATION_TEMPLATE_CHANNELS.includes(source.channel)
      ? source.channel
      : '',
    locale: typeof source.locale === 'string' && source.locale
      ? source.locale
      : 'en',
    version:
      Number.isFinite(version) && version > 0 ? Math.trunc(version) : 0,
    status: NOTIFICATION_TEMPLATE_STATUSES.includes(source.status)
      ? source.status
      : 'draft',
    subject: typeof source.subject === 'string' ? source.subject : null,
    text: typeof source.text === 'string' ? source.text : '',
    html: typeof source.html === 'string' ? source.html : null,
    variables,
    publishedAt: dateText(source.publishedAt),
    createdBy: entityId(source.createdBy) || null,
    updatedBy: entityId(source.updatedBy) || null,
    createdAt: dateText(source.createdAt),
    updatedAt: dateText(source.updatedAt),
  };
}

export function normalizeNotificationTemplatePreview(raw) {
  const source = isPlainObject(raw) ? raw : {};
  const version = Number(source.version);

  return {
    id: entityId(source),
    key: typeof source.key === 'string' ? source.key : '',
    channel: NOTIFICATION_TEMPLATE_CHANNELS.includes(source.channel)
      ? source.channel
      : '',
    locale: typeof source.locale === 'string' ? source.locale : '',
    version:
      Number.isFinite(version) && version > 0 ? Math.trunc(version) : 0,
    status: NOTIFICATION_TEMPLATE_STATUSES.includes(source.status)
      ? source.status
      : '',
    subject: typeof source.subject === 'string' ? source.subject : null,
    text: typeof source.text === 'string' ? source.text : '',
    html: typeof source.html === 'string' ? source.html : null,
  };
}

// Only the id (plus a few display fields) is needed after a one-off resend.
export function normalizeQueuedNotification(raw) {
  const source = isPlainObject(raw) ? raw : {};

  return {
    id: entityId(source),
    type: typeof source.type === 'string' ? source.type : '',
    channel: typeof source.channel === 'string' ? source.channel : '',
    recipient: typeof source.recipient === 'string' ? source.recipient : '',
    template: typeof source.template === 'string' ? source.template : '',
    status: typeof source.status === 'string' ? source.status : 'pending',
    createdAt: dateText(source.createdAt),
  };
}
