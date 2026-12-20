// Announcement helpers shared by the admin BFF and browser UI.
//
// The API mounts announcement administration at /v1/admin/announcements and
// only ever sends to users whose marketing notification preference is on.
// These helpers mirror the API's validation rules (title/body limits, role
// key pattern, Mongo ObjectId user ids), normalise populated documents and
// translate the send form into the API payload.

import { formatFinanceDateTime } from './finance.js';

export const ANNOUNCEMENT_PAGE_SIZE = 25;
export const ANNOUNCEMENT_MAX_PAGE_SIZE = 100;
export const ANNOUNCEMENT_MAX_TITLE_LENGTH = 200;
export const ANNOUNCEMENT_MAX_BODY_LENGTH = 50000;

export const ANNOUNCEMENT_ROLE_PATTERN = /^[a-z][a-zA-Z0-9_-]{1,63}$/;
export const ANNOUNCEMENT_OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export const ANNOUNCEMENT_STATUSES = Object.freeze([
  'draft',
  'scheduled',
  'sending',
  'sent',
  'cancelled',
  'failed',
]);

export const ANNOUNCEMENT_STATUS_LABELS = Object.freeze({
  draft: 'Draft',
  scheduled: 'Scheduled',
  sending: 'Sending',
  sent: 'Sent',
  cancelled: 'Cancelled',
  failed: 'Failed',
});

export const ANNOUNCEMENT_STATUS_TONES = Object.freeze({
  draft: 'neutral',
  scheduled: 'warning',
  sending: 'warning',
  sent: 'positive',
  cancelled: 'neutral',
  failed: 'danger',
});

export const ANNOUNCEMENT_STATUS_DESCRIPTIONS = Object.freeze({
  draft: 'This draft can still be edited. Preview the audience before sending.',
  scheduled:
    'The worker will pick this announcement up at its scheduled time. You can still cancel it before it is sent.',
  sending:
    'The worker is queueing notifications for this announcement. Cancelling stops the remaining deliveries.',
  sent: 'This announcement has been sent and can no longer be edited or cancelled.',
  cancelled:
    'This announcement was cancelled. Pending notifications for it were also cancelled.',
  failed:
    'The worker could not finish sending this announcement. Review the error below, then send it again or cancel it.',
});

const ANNOUNCEMENT_ERROR_MESSAGES = Object.freeze({
  ANNOUNCEMENT_NOT_FOUND:
    'That announcement no longer exists. Reload the list and try again.',
  ANNOUNCEMENT_IMMUTABLE:
    'Only draft announcements can be edited. Reload to see the current status.',
  ANNOUNCEMENT_CONFIRM_REQUIRED:
    'Tick the confirmation checkbox after reviewing the audience preview before sending.',
  ANNOUNCEMENT_NOT_SENDABLE:
    'Only draft, scheduled or failed announcements can be sent. Reload to see the current status.',
  ANNOUNCEMENT_NOT_CANCELLABLE:
    'This announcement has already finished and cannot be cancelled.',
  UNKNOWN_ROLE:
    'One or more audience roles do not exist. Remove them and try again.',
  VALIDATION_ERROR: 'Check the highlighted fields and try again.',
  PERMISSION_DENIED:
    'You do not have permission to manage announcements.',
});

export const EMPTY_ANNOUNCEMENT_FORM = Object.freeze({
  title: '',
  body: '',
  roles: '',
  userIds: '',
});

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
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

function isBlank(value) {
  return value === undefined || value === null || value === '';
}

function entityId(value) {
  if (!value) return '';

  if (typeof value === 'string') return value.trim();

  if (isPlainObject(value)) {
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

function countOrZero(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return 0;

  return Math.max(0, Math.trunc(number));
}

function nullableCount(value) {
  if (value === null || value === undefined || value === '') return null;

  const number = Number(value);

  return Number.isFinite(number) ? Math.max(0, Math.trunc(number)) : null;
}

function isoDateTime(value) {
  if (typeof value !== 'string') return null;

  const text = value.trim();

  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      text
    )
  ) {
    return null;
  }

  if (Number.isNaN(Date.parse(text))) return null;

  return new Date(text).toISOString();
}

export function isAnnouncementId(value) {
  return (
    typeof value === 'string' &&
    ANNOUNCEMENT_OBJECT_ID_PATTERN.test(value.trim())
  );
}

export function announcementStatusLabel(status) {
  return ANNOUNCEMENT_STATUS_LABELS[status] || 'Unknown';
}

export function announcementStatusTone(status) {
  return ANNOUNCEMENT_STATUS_TONES[status] || 'neutral';
}

export function announcementStatusDescription(status) {
  return ANNOUNCEMENT_STATUS_DESCRIPTIONS[status] || '';
}

export function announcementErrorMessage(errorCode, fallback) {
  return (
    ANNOUNCEMENT_ERROR_MESSAGES[errorCode] ||
    fallback ||
    'We could not complete that announcement change. Please try again.'
  );
}

export function isAnnouncementEditable(announcement) {
  return announcement?.status === 'draft';
}

export function isAnnouncementSendable(announcement) {
  return ['draft', 'scheduled', 'failed'].includes(announcement?.status);
}

export function isAnnouncementCancellable(announcement) {
  return (
    Boolean(announcement?.status) &&
    announcement.status !== 'sent' &&
    announcement.status !== 'cancelled'
  );
}

// Accept comma/whitespace separated form text as well as the API's string
// arrays. Duplicates are removed while order is retained. Returns null when
// the input is neither text nor an array of strings so validators can report
// a useful field error.
function parseTokenList(value) {
  if (value === undefined || value === null || value === '') return [];

  let rawTokens;

  if (Array.isArray(value)) {
    rawTokens = value;
  } else if (typeof value === 'string') {
    rawTokens = value.split(/[\s,]+/);
  } else {
    return null;
  }

  const tokens = [];

  for (const entry of rawTokens) {
    if (typeof entry !== 'string') return null;

    const token = entry.trim();

    if (token) tokens.push(token);
  }

  return [...new Set(tokens)];
}

export function parseAudienceRoles(value) {
  return parseTokenList(value) || [];
}

export function parseAudienceUserIds(value) {
  return parseTokenList(value) || [];
}

function readAudienceInput(input) {
  if (hasOwn(input, 'audience')) {
    if (!isPlainObject(input.audience)) {
      return { invalid: true };
    }

    return {
      invalid: false,
      roles: input.audience.roles,
      userIds: input.audience.userIds,
    };
  }

  if (hasOwn(input, 'roles') || hasOwn(input, 'userIds')) {
    return {
      invalid: false,
      roles: input.roles,
      userIds: input.userIds,
    };
  }

  return { invalid: false, roles: undefined, userIds: undefined };
}

function validateAudience(input, errors) {
  const raw = readAudienceInput(input);

  if (raw.invalid) {
    errors.audience = 'Choose audience roles or user IDs.';
    return { roles: [], userIds: [] };
  }

  const roles = parseTokenList(raw.roles);
  const userIds = parseTokenList(raw.userIds);

  if (roles === null) {
    errors.roles = 'Enter role keys as comma-separated text.';
  } else {
    const invalidRoles = roles.filter(
      (role) => !ANNOUNCEMENT_ROLE_PATTERN.test(role)
    );

    if (invalidRoles.length) {
      errors.roles = `Role keys must start with a lowercase letter and be 2–64 letters, numbers, underscores or hyphens (invalid: ${invalidRoles
        .slice(0, 3)
        .join(', ')}).`;
    }
  }

  if (userIds === null) {
    errors.userIds = 'Enter user IDs as comma- or line-separated values.';
  } else {
    const invalidIds = userIds.filter(
      (id) => !ANNOUNCEMENT_OBJECT_ID_PATTERN.test(id)
    );

    if (invalidIds.length) {
      errors.userIds = `Enter 24-character hex user IDs (invalid: ${invalidIds
        .slice(0, 3)
        .join(', ')}).`;
    }
  }

  return {
    roles: roles || [],
    userIds: userIds || [],
  };
}

function validateTitle(value, errors) {
  if (typeof value !== 'string' || !value.trim()) {
    errors.title = 'Enter an announcement title.';
    return '';
  }

  const title = value.trim();

  if (title.length > ANNOUNCEMENT_MAX_TITLE_LENGTH) {
    errors.title = `Keep the title to ${ANNOUNCEMENT_MAX_TITLE_LENGTH} characters or fewer.`;
  }

  return title;
}

function validateBody(value, errors) {
  if (typeof value !== 'string' || !value.trim()) {
    errors.body = 'Enter the announcement message.';
    return '';
  }

  const body = value.trim();

  if (body.length > ANNOUNCEMENT_MAX_BODY_LENGTH) {
    errors.body = `Keep the message to ${ANNOUNCEMENT_MAX_BODY_LENGTH.toLocaleString(
      'en-US'
    )} characters or fewer.`;
  }

  return body;
}

// Validate the full create/edit form. The form holds the audience as two
// text fields (`roles`, `userIds`) while API payloads use
// `audience: { roles, userIds }`; both shapes are accepted.
export function validateAnnouncementInput(input = {}) {
  const errors = {};

  if (!isPlainObject(input)) {
    return {
      valid: false,
      errors: { form: 'Check the announcement details and try again.' },
      value: {},
    };
  }

  const title = validateTitle(input.title, errors);
  const body = validateBody(input.body, errors);
  const audience = validateAudience(input, errors);

  const valid = Object.keys(errors).length === 0;

  return {
    valid,
    errors,
    value: valid ? { title, body, audience } : {},
  };
}

// PATCH accepts any subset of title, body and audience (at least one field).
export function validateAnnouncementUpdate(input = {}) {
  const errors = {};

  if (!isPlainObject(input)) {
    return {
      valid: false,
      errors: { form: 'Check the announcement details and try again.' },
      value: {},
    };
  }

  const value = {};
  let fieldCount = 0;

  if (hasOwn(input, 'title')) {
    fieldCount += 1;
    value.title = validateTitle(input.title, errors);
  }

  if (hasOwn(input, 'body')) {
    fieldCount += 1;
    value.body = validateBody(input.body, errors);
  }

  if (
    hasOwn(input, 'audience') ||
    hasOwn(input, 'roles') ||
    hasOwn(input, 'userIds')
  ) {
    fieldCount += 1;
    value.audience = validateAudience(input, errors);
  }

  if (fieldCount === 0) {
    errors.form = 'Choose at least one announcement field to update.';
  }

  const valid = Object.keys(errors).length === 0;

  return { valid, errors, value: valid ? value : {} };
}

export function validateAnnouncementListQuery(input = {}) {
  const errors = {};
  const value = {};
  const source = isPlainObject(input) ? input : {};
  const raw = {
    status: firstQueryValue(source.status),
    page: firstQueryValue(source.page),
    limit: firstQueryValue(source.limit),
  };

  if (!isBlank(raw.status)) {
    const status = trimmedText(raw.status);

    if (ANNOUNCEMENT_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Choose a valid announcement status.';
  }

  const page = isBlank(raw.page) ? 1 : parseInteger(raw.page);
  const limit = isBlank(raw.limit)
    ? ANNOUNCEMENT_PAGE_SIZE
    : parseInteger(raw.limit);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page.';
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > ANNOUNCEMENT_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${ANNOUNCEMENT_MAX_PAGE_SIZE} items per page.`;
  }

  if (!errors.page) value.page = page;
  if (!errors.limit) value.limit = limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function buildAnnouncementListQuery(value = {}) {
  const params = new URLSearchParams();

  params.set('page', String(Number(value.page) || 1));
  params.set(
    'limit',
    String(Number(value.limit) || ANNOUNCEMENT_PAGE_SIZE)
  );

  if (value.status) params.set('status', String(value.status));

  return params.toString();
}

export function validateSendAnnouncementInput(input = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};

  if (source.confirm !== true) {
    errors.confirm =
      'Confirm that you have reviewed the audience preview before sending.';
  }

  let scheduledAt = null;

  if (
    source.scheduledAt !== undefined &&
    source.scheduledAt !== null &&
    source.scheduledAt !== ''
  ) {
    const iso = isoDateTime(source.scheduledAt);

    if (!iso) {
      errors.scheduledAt =
        'Enter a valid date and time, or leave it blank to send as soon as possible.';
    } else {
      scheduledAt = iso;
    }
  }

  const valid = Object.keys(errors).length === 0;

  return {
    valid,
    errors,
    value: valid ? { confirm: true, scheduledAt } : {},
  };
}

function normalizeActor(value) {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'string') {
    return { id: value.trim(), username: '', email: '', role: '' };
  }

  if (!isPlainObject(value)) return null;

  const actor = {
    id: entityId(value),
    username: typeof value.username === 'string' ? value.username : '',
    email: typeof value.email === 'string' ? value.email : '',
    role: typeof value.role === 'string' ? value.role : '',
  };

  if (!actor.id && !actor.username && !actor.email && !actor.role) return null;

  return actor;
}

function normalizeSampleRecipient(raw) {
  const source = isPlainObject(raw) ? raw : {};

  return {
    id: entityId(source),
    username: typeof source.username === 'string' ? source.username : '',
    email: typeof source.email === 'string' ? source.email : '',
    role: typeof source.role === 'string' ? source.role : '',
  };
}

function normalizeRendered(raw) {
  const source = isPlainObject(raw) ? raw : {};
  const version = source.version;

  return {
    subject: typeof source.subject === 'string' ? source.subject : null,
    text: typeof source.text === 'string' ? source.text : '',
    html: typeof source.html === 'string' ? source.html : null,
    source: typeof source.source === 'string' ? source.source : '',
    version:
      version !== null &&
      version !== undefined &&
      version !== '' &&
      Number.isFinite(Number(version))
        ? Number(version)
        : null,
  };
}

// Normalise either a serialized API model (`id`) or a raw Mongoose document
// (`_id`). The API's toJSON plugin strips createdAt/updatedAt from newly
// mutated entities, so timestamps are always optional.
export function normalizeAnnouncement(raw) {
  const source = isPlainObject(raw) ? raw : {};
  const audience = isPlainObject(source.audience) ? source.audience : {};
  const roles = Array.isArray(audience.roles)
    ? [
        ...new Set(
          audience.roles
            .filter((role) => typeof role === 'string')
            .map((role) => role.trim())
            .filter(Boolean)
        ),
      ]
    : [];
  const userIds = Array.isArray(audience.userIds)
    ? [
        ...new Set(
          audience.userIds.map((id) => entityId(id)).filter(Boolean)
        ),
      ]
    : [];

  return {
    id: entityId(source),
    title: typeof source.title === 'string' ? source.title : '',
    body: typeof source.body === 'string' ? source.body : '',
    audience: { roles, userIds },
    status: ANNOUNCEMENT_STATUSES.includes(source.status)
      ? source.status
      : 'draft',
    scheduledAt: dateText(source.scheduledAt),
    startedAt: dateText(source.startedAt),
    sentAt: dateText(source.sentAt),
    cancelledAt: dateText(source.cancelledAt),
    failedAt: dateText(source.failedAt),
    recipientCount: countOrZero(source.recipientCount),
    queuedCount: countOrZero(source.queuedCount),
    lastError:
      typeof source.lastError === 'string' && source.lastError
        ? source.lastError
        : null,
    createdBy: normalizeActor(source.createdBy),
    updatedBy: normalizeActor(source.updatedBy),
    createdAt: dateText(source.createdAt),
    updatedAt: dateText(source.updatedAt),
  };
}

// Normalise the preview payload returned by
// GET /v1/admin/announcements/:id/preview. The rendered email is intentionally
// kept as plain strings so the UI can escape it or place the HTML in a
// sandboxed iframe.
export function normalizeAnnouncementPreview(raw) {
  const source = isPlainObject(raw) ? raw : {};

  return {
    announcement: normalizeAnnouncement(source.announcement),
    estimatedRecipients: countOrZero(source.estimatedRecipients),
    sampleRecipients: Array.isArray(source.sampleRecipients)
      ? source.sampleRecipients
          .filter((entry) => isPlainObject(entry))
          .map(normalizeSampleRecipient)
      : [],
    rendered: normalizeRendered(source.rendered),
  };
}

// The API filters previews and sends to users whose marketing preference is
// on. The UI must say so next to the estimate.
export function marketingOptInNotice(estimatedRecipients) {
  const count = countOrZero(estimatedRecipients);

  return `Only users who have opted in to marketing notifications are included in this audience. Estimated recipients: ${count}.`;
}

export function formatAnnouncementAudience(audience) {
  const source = isPlainObject(audience) ? audience : {};
  const roles = Array.isArray(source.roles)
    ? source.roles.filter((role) => typeof role === 'string' && role)
    : [];
  const userIds = Array.isArray(source.userIds)
    ? source.userIds.filter(Boolean)
    : [];
  const parts = [];

  if (roles.length) parts.push(`Roles: ${roles.join(', ')}`);

  if (userIds.length) {
    parts.push(
      `${userIds.length} specific user${userIds.length === 1 ? '' : 's'}`
    );
  }

  return parts.length ? parts.join(' · ') : 'All marketing subscribers';
}

export function formatAnnouncementDateTime(value) {
  return formatFinanceDateTime(value);
}

export function announcementCreatorName(actor) {
  if (!actor) return 'Unknown administrator';

  return actor.username || actor.email || 'Unknown administrator';
}

export function announcementActorDetail(actor) {
  if (!actor) return '';

  return [actor.email, actor.role].filter(Boolean).join(' · ');
}

export function toAnnouncementFormValues(announcement) {
  const source = normalizeAnnouncement(announcement);

  return {
    title: source.title,
    body: source.body,
    roles: source.audience.roles.join(', '),
    userIds: source.audience.userIds.join('\n'),
  };
}

function pad(value) {
  return String(value).padStart(2, '0');
}

// Convert an ISO timestamp into the local `datetime-local` input format.
export function toDateTimeLocal(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Convert a `datetime-local` value (local time, no zone) to an ISO timestamp.
// Returns '' for blank input and null for text the browser cannot parse.
export function fromDateTimeLocal(value) {
  const text = typeof value === 'string' ? value.trim() : '';

  if (!text) return '';

  const date = new Date(text);

  if (Number.isNaN(date.getTime())) return null;

  return date.toISOString();
}

export function isFutureAnnouncementTime(value, now = Date.now()) {
  if (!value) return false;

  const time = new Date(value).getTime();
  const nowMs = now instanceof Date ? now.getTime() : Number(now);

  return Number.isFinite(time) && Number.isFinite(nowMs) && time > nowMs;
}
