// Support ticket helpers shared by the admin BFF and browser UI.
//
// The status transition table, filter validation and operator-facing error
// copy mirror the support API so the admin app can reject bad input before it
// leaves the browser and explain upstream conflicts consistently.

import {
  formatRecoveryDateTime,
  isObjectId,
  shortId,
} from './recovery.js';

export const SUPPORT_PAGE_SIZE = 25;
export const SUPPORT_MESSAGE_PAGE_SIZE = 50;
export const SUPPORT_MAX_PAGE_SIZE = 100;
export const SUPPORT_MESSAGE_MAX_PAGE_SIZE = 100;
export const SUPPORT_REPLY_MAX_LENGTH = 50000;
export const SUPPORT_REPLY_SUBJECT_MAX_LENGTH = 300;
export const SUPPORT_EMAIL_MAX_LENGTH = 254;

export const SUPPORT_STATUSES = Object.freeze([
  'new',
  'open',
  'pending',
  'resolved',
  'closed',
]);

export const SUPPORT_CATEGORIES = Object.freeze([
  'booking',
  'payment',
  'account',
  'tour',
  'other',
]);

export const SUPPORT_PRIORITIES = Object.freeze([
  'low',
  'normal',
  'high',
  'urgent',
]);

export const SUPPORT_SOURCES = Object.freeze([
  'contact',
  'booking_inquiry',
  'email',
  'admin',
  'other',
]);

export const SUPPORT_STATUS_LABELS = Object.freeze({
  new: 'New',
  open: 'Open',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
});

export const SUPPORT_CATEGORY_LABELS = Object.freeze({
  booking: 'Booking',
  payment: 'Payment',
  account: 'Account',
  tour: 'Tour',
  other: 'Other',
});

export const SUPPORT_PRIORITY_LABELS = Object.freeze({
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  urgent: 'Urgent',
});

export const SUPPORT_SOURCE_LABELS = Object.freeze({
  contact: 'Contact form',
  booking_inquiry: 'Booking inquiry',
  email: 'Email',
  admin: 'Admin',
  other: 'Other',
});

export const SUPPORT_CHANNEL_LABELS = Object.freeze({
  email: 'Email',
  sms: 'SMS',
  whatsapp: 'WhatsApp',
  phone: 'Phone',
  website: 'Website',
  note: 'Note',
});

export const SUPPORT_DIRECTION_LABELS = Object.freeze({
  inbound: 'Inbound',
  outbound: 'Outbound',
  internal: 'Internal note',
});

export const SUPPORT_VISIBILITY_LABELS = Object.freeze({
  customer: 'Customer',
  internal: 'Internal',
});

export const SUPPORT_STATUS_TONES = Object.freeze({
  new: 'warning',
  open: 'positive',
  pending: 'warning',
  resolved: 'positive',
  closed: 'neutral',
});

export const SUPPORT_PRIORITY_TONES = Object.freeze({
  low: 'neutral',
  normal: 'neutral',
  high: 'warning',
  urgent: 'danger',
});

// Mirrors STATUS_TRANSITIONS in the support API's support.service.js.
export const SUPPORT_STATUS_TRANSITIONS = Object.freeze({
  new: Object.freeze(['open', 'pending', 'resolved', 'closed']),
  open: Object.freeze(['pending', 'resolved', 'closed']),
  pending: Object.freeze(['open', 'resolved', 'closed']),
  resolved: Object.freeze(['open', 'pending', 'closed']),
  closed: Object.freeze([]),
});

export const SUPPORT_ERROR_MESSAGES = Object.freeze({
  SUPPORT_TICKET_STALE:
    'This ticket changed while you were working on it. We reloaded the latest state — review it and try again.',
  SUPPORT_STATUS_TRANSITION_INVALID:
    'That status change is not allowed for this ticket. We reloaded the latest state — choose another next status.',
  SUPPORT_ASSIGNEE_INVALID:
    'That person cannot take support tickets. Choose an active team member with support access.',
  SUPPORT_ASSIGNEE_NOT_FOUND:
    'That assignee could not be found. Choose another team member.',
  SUPPORT_TICKET_CLOSED:
    'This ticket is closed. Reopen it before replying.',
  SUPPORT_RECIPIENT_EMAIL_REQUIRED:
    'This ticket has no requester email address, so a reply cannot be sent. Add a requester email first.',
  SUPPORT_TICKET_NOT_FOUND:
    'This support ticket could not be found. It may have been removed.',
});

export const SUPPORT_RELOAD_ERROR_CODES = Object.freeze([
  'SUPPORT_TICKET_STALE',
  'SUPPORT_STATUS_TRANSITION_INVALID',
]);

export function supportStatusLabel(value) {
  return SUPPORT_STATUS_LABELS[value] || value || 'Unknown';
}

export function supportCategoryLabel(value) {
  return SUPPORT_CATEGORY_LABELS[value] || value || 'Other';
}

export function supportPriorityLabel(value) {
  return SUPPORT_PRIORITY_LABELS[value] || value || 'Normal';
}

export function supportSourceLabel(value) {
  return SUPPORT_SOURCE_LABELS[value] || value || 'Other';
}

export function supportChannelLabel(value) {
  return SUPPORT_CHANNEL_LABELS[value] || value || 'Email';
}

export function supportDirectionLabel(value) {
  return SUPPORT_DIRECTION_LABELS[value] || value || 'Message';
}

export function supportVisibilityLabel(value) {
  return SUPPORT_VISIBILITY_LABELS[value] || value || 'Message';
}

export function supportStatusTone(status) {
  return SUPPORT_STATUS_TONES[status] || 'neutral';
}

export function supportPriorityTone(priority) {
  return SUPPORT_PRIORITY_TONES[priority] || 'neutral';
}

export function allowedSupportStatusTransitions(status) {
  const next = SUPPORT_STATUS_TRANSITIONS[status];
  return Array.isArray(next) ? [...next] : [];
}

export function canSupportTransitionStatus(from, to) {
  return allowedSupportStatusTransitions(from).includes(to);
}

export function formatSupportDateTime(value) {
  return formatRecoveryDateTime(value);
}

export function supportRelationId(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    return String(value.id || value._id || '');
  }
  return String(value);
}

export function supportTicketReference(ticket) {
  if (ticket?.reference) return ticket.reference;
  const id = supportRelationId(ticket);
  return id ? `Ticket ${shortId(id)}` : 'Support ticket';
}

export function supportRequester(ticket) {
  const requester = ticket?.requester;
  return requester && typeof requester === 'object' ? requester : {};
}

export function supportRequesterName(ticket) {
  return supportRequester(ticket).name || '';
}

export function supportRequesterEmail(ticket) {
  return supportRequester(ticket).email || '';
}

export function supportPersonLabel(person, fallback = '') {
  if (!person || typeof person !== 'object') return fallback;
  return (
    person.username ||
    person.email ||
    person.name ||
    person.authorName ||
    fallback
  );
}

export function supportMessageAuthorName(message) {
  const author = message?.author;

  if (author && typeof author === 'object') {
    return (
      author.username ||
      author.email ||
      message?.authorName ||
      'Support agent'
    );
  }

  if (message?.authorName) return message.authorName;
  if (typeof author === 'string' && author) {
    return `User ${author.slice(-6)}`;
  }

  return message?.direction === 'inbound' ? 'Requester' : 'Support agent';
}

export function supportMessageTime(message) {
  return message?.createdAt || message?.sentAt || message?.updatedAt || '';
}

export function firstSupportError(errors, fallback = 'Check the request and try again.') {
  return Object.values(errors || {})[0] || fallback;
}

export const SUPPORT_ERROR_COPY = SUPPORT_ERROR_MESSAGES;

export function supportErrorMessage(
  error,
  fallback = 'We could not complete that request. Please try again.'
) {
  const code =
    typeof error === 'string' ? error : error?.errorCode || error?.code;

  if (code && SUPPORT_ERROR_MESSAGES[code]) {
    return SUPPORT_ERROR_MESSAGES[code];
  }

  if (typeof error?.message === 'string' && error.message.trim()) {
    return error.message.trim();
  }

  return fallback;
}

export function isSupportReloadError(error) {
  const code =
    typeof error === 'string' ? error : error?.errorCode || error?.code;
  return SUPPORT_RELOAD_ERROR_CODES.includes(code);
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function queryText(value) {
  const first = firstQueryValue(value);
  return typeof first === 'string' ? first.trim() : '';
}

function isIsoDateString(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_PATTERN.exec(value);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));

  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return false;
  }

  return !Number.isNaN(Date.parse(value));
}

export function validateSupportListQuery(input = {}) {
  const source =
    input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const errors = {};
  const value = {};

  const status = queryText(source.status);
  if (status) {
    if (SUPPORT_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Choose a valid ticket status';
  }

  const category = queryText(source.category);
  if (category) {
    if (SUPPORT_CATEGORIES.includes(category)) value.category = category;
    else errors.category = 'Choose a valid ticket category';
  }

  const priority = queryText(source.priority);
  if (priority) {
    if (SUPPORT_PRIORITIES.includes(priority)) value.priority = priority;
    else errors.priority = 'Choose a valid ticket priority';
  }

  const sourceValue = queryText(source.source);
  if (sourceValue) {
    if (SUPPORT_SOURCES.includes(sourceValue)) value.source = sourceValue;
    else errors.source = 'Choose a valid ticket source';
  }

  for (const key of ['assignee', 'user', 'booking']) {
    const raw = queryText(source[key]);
    if (!raw) continue;

    if (isObjectId(raw)) value[key] = raw;
    else errors[key] = 'Enter a valid 24-character ID';
  }

  const email = queryText(source.email);
  if (email) {
    if (
      email.length > SUPPORT_EMAIL_MAX_LENGTH ||
      !EMAIL_PATTERN.test(email)
    ) {
      errors.email = 'Enter a valid email address';
    } else {
      value.email = email.toLowerCase();
    }
  }

  let fromTime = null;
  let toTime = null;

  const from = queryText(source.from);
  if (from) {
    if (isIsoDateString(from)) {
      value.from = from;
      fromTime = Date.parse(from);
    } else {
      errors.from = 'Enter a valid ISO date';
    }
  }

  const to = queryText(source.to);
  if (to) {
    if (isIsoDateString(to)) {
      value.to = to;
      toTime = Date.parse(to);
    } else {
      errors.to = 'Enter a valid ISO date';
    }
  }

  if (
    fromTime !== null &&
    toTime !== null &&
    fromTime >= toTime
  ) {
    errors.from = 'The start date must be before the end date';
  }

  const pageRaw = firstQueryValue(source.page);
  const limitRaw = firstQueryValue(source.limit);
  const page =
    pageRaw === undefined || pageRaw === null || pageRaw === ''
      ? 1
      : Number(pageRaw);
  const limit =
    limitRaw === undefined || limitRaw === null || limitRaw === ''
      ? SUPPORT_PAGE_SIZE
      : Number(limitRaw);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  } else {
    value.page = page;
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > SUPPORT_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${SUPPORT_MAX_PAGE_SIZE} tickets per page`;
  } else {
    value.limit = limit;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateSupportReplyInput(input = {}) {
  const source =
    input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const errors = {};
  const value = {};

  const body = typeof source.body === 'string' ? source.body.trim() : '';

  if (!body) {
    errors.body = 'Enter a reply message';
  } else if (body.length > SUPPORT_REPLY_MAX_LENGTH) {
    errors.body = `Reply must be ${SUPPORT_REPLY_MAX_LENGTH.toLocaleString(
      'en-US'
    )} characters or fewer`;
  } else {
    value.body = body;
  }

  const rawSubject = source.subject;

  if (rawSubject === null) {
    value.subject = null;
  } else if (rawSubject === undefined) {
    // The API uses "Re: <ticket subject>" when no subject is supplied.
  } else if (typeof rawSubject !== 'string') {
    errors.subject = 'Enter a valid subject';
  } else {
    const subject = rawSubject.trim();

    if (subject.length > SUPPORT_REPLY_SUBJECT_MAX_LENGTH) {
      errors.subject = `Subject must be ${SUPPORT_REPLY_SUBJECT_MAX_LENGTH} characters or fewer`;
    } else if (subject) {
      value.subject = subject;
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

const SUPPORT_UPDATE_KEYS = Object.freeze([
  'status',
  'expectedStatus',
  'priority',
  'assigneeId',
]);

export function validateSupportUpdateInput(input = {}) {
  const source =
    input && typeof input === 'object' && !Array.isArray(input) ? input : null;

  if (!source) {
    return {
      valid: false,
      errors: { form: 'Choose at least one change to apply' },
      value: {},
    };
  }

  const errors = {};
  const value = {};
  const hasOwn = (key) =>
    Object.prototype.hasOwnProperty.call(source, key);

  for (const key of Object.keys(source)) {
    if (!SUPPORT_UPDATE_KEYS.includes(key)) {
      errors[key] = 'That field cannot be updated here';
    }
  }

  if (hasOwn('status')) {
    if (SUPPORT_STATUSES.includes(source.status)) {
      value.status = source.status;
    } else {
      errors.status = 'Choose a valid ticket status';
    }
  }

  if (hasOwn('expectedStatus')) {
    if (SUPPORT_STATUSES.includes(source.expectedStatus)) {
      value.expectedStatus = source.expectedStatus;
    } else {
      errors.expectedStatus = 'Choose a valid expected status';
    }
  }

  if (hasOwn('priority')) {
    if (SUPPORT_PRIORITIES.includes(source.priority)) {
      value.priority = source.priority;
    } else {
      errors.priority = 'Choose a valid ticket priority';
    }
  }

  if (hasOwn('assigneeId')) {
    if (source.assigneeId === null) {
      value.assigneeId = null;
    } else if (
      typeof source.assigneeId === 'string' &&
      isObjectId(source.assigneeId.trim())
    ) {
      value.assigneeId = source.assigneeId.trim();
    } else {
      errors.assigneeId = 'Choose a valid assignee';
    }
  }

  if (!SUPPORT_UPDATE_KEYS.some((key) => hasOwn(key))) {
    errors.form = 'Choose at least one change to apply';
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}
