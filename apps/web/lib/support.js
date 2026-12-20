// Pure helpers for the traveller support centre: request validation, guest
// access-token storage and user-facing error copy. No Next.js imports so the
// validator and token helpers can be unit tested directly.

import { isObjectId } from './ids.js';
import { isValidEmail, normalizeText, stripHeaderBreaks } from './validation.js';

export const SUPPORT_CATEGORIES = Object.freeze([
  { value: 'booking', label: 'Booking' },
  { value: 'payment', label: 'Payment' },
  { value: 'account', label: 'Account' },
  { value: 'tour', label: 'Tour' },
  { value: 'other', label: 'Other' },
]);

export const SUPPORT_CATEGORY_VALUES = Object.freeze(
  SUPPORT_CATEGORIES.map((category) => category.value)
);

export const SUPPORT_STATUS_LABELS = Object.freeze({
  new: 'New',
  open: 'Open',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
});

export const SUPPORT_LIMITS = Object.freeze({
  subjectMin: 3,
  subjectMax: 200,
  messageMax: 50000,
  replyMax: 50000,
  nameMax: 150,
  emailMax: 254,
  phoneMin: 3,
  phoneMax: 40,
});

// The guest receipt token is opaque; only its length and header shape are
// checked here. The API is the authority on whether it matches a ticket.
export const SUPPORT_ACCESS_TOKEN_HEADER = 'X-Support-Access-Token';
export const SUPPORT_ACCESS_TOKEN_MAX_LENGTH = 256;

// Guest access tokens live in localStorage for the API's 30-day validity
// window, keyed by ticket id. The email fragment is never persisted as a URL.
export const SUPPORT_TOKEN_STORAGE_KEY = 'vz.support.access-tokens';
export const SUPPORT_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function supportCategoryLabel(value) {
  return (
    SUPPORT_CATEGORIES.find((category) => category.value === value)?.label ||
    'Other'
  );
}

export function supportStatusLabel(value) {
  return SUPPORT_STATUS_LABELS[value] || 'Support ticket';
}

function plainObject(input) {
  return input && typeof input === 'object' && !Array.isArray(input)
    ? input
    : {};
}

export function validateSupportIntake(input = {}, { signedIn = false } = {}) {
  const source = plainObject(input);
  const errors = {};

  const subject = stripHeaderBreaks(source.subject);
  if (!subject) {
    errors.subject = 'Add a subject for your request.';
  } else if (subject.length < SUPPORT_LIMITS.subjectMin) {
    errors.subject = `Subject must be at least ${SUPPORT_LIMITS.subjectMin} characters.`;
  } else if (subject.length > SUPPORT_LIMITS.subjectMax) {
    errors.subject = `Subject must be ${SUPPORT_LIMITS.subjectMax} characters or fewer.`;
  }

  let category = 'other';
  if (
    source.category !== undefined &&
    source.category !== null &&
    source.category !== ''
  ) {
    if (
      typeof source.category !== 'string' ||
      !SUPPORT_CATEGORY_VALUES.includes(source.category.trim())
    ) {
      errors.category = 'Choose a valid support category.';
    } else {
      category = source.category.trim();
    }
  }

  const message = normalizeText(source.message);
  if (!message) {
    errors.message = 'Tell us how we can help.';
  } else if (message.length > SUPPORT_LIMITS.messageMax) {
    errors.message = `Message must be ${SUPPORT_LIMITS.messageMax} characters or fewer.`;
  }

  const name = stripHeaderBreaks(source.name);
  if (name.length > SUPPORT_LIMITS.nameMax) {
    errors.name = `Name must be ${SUPPORT_LIMITS.nameMax} characters or fewer.`;
  }

  const phone = stripHeaderBreaks(source.phone);
  if (phone.length > 0 && phone.length < SUPPORT_LIMITS.phoneMin) {
    errors.phone = `Phone number must be at least ${SUPPORT_LIMITS.phoneMin} characters.`;
  } else if (phone.length > SUPPORT_LIMITS.phoneMax) {
    errors.phone = `Phone number must be ${SUPPORT_LIMITS.phoneMax} characters or fewer.`;
  }

  // Signed-in tickets are linked to the account and the API replies to the
  // account email, so a submitted email is neither required nor forwarded.
  let email = '';
  if (!signedIn) {
    email = normalizeText(source.email).toLowerCase();
    if (!email) {
      errors.email =
        'Add an email address so we can send your ticket access link.';
    } else if (email.length > SUPPORT_LIMITS.emailMax) {
      errors.email = `Email must be ${SUPPORT_LIMITS.emailMax} characters or fewer.`;
    } else if (!isValidEmail(email)) {
      errors.email = 'Enter a valid email address.';
    }
  }

  // Only these whitelisted fields are ever returned for forwarding to the
  // API. Client-supplied status, priority, assignee, tags or user ids are
  // dropped here rather than rejected so nothing internal can leak through.
  const value = { subject, category, message };
  if (name) value.name = name;
  if (phone) value.phone = phone;
  if (!signedIn && email) value.email = email;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateSupportReply(input = {}) {
  const source = plainObject(input);
  const errors = {};
  const body = normalizeText(source.body);

  if (!body) {
    errors.body = 'Write a reply before sending it.';
  } else if (body.length > SUPPORT_LIMITS.replyMax) {
    errors.body = `Reply must be ${SUPPORT_LIMITS.replyMax} characters or fewer.`;
  }

  return { valid: Object.keys(errors).length === 0, errors, value: { body } };
}

export function parseSupportAccessTokenHeader(value) {
  if (Array.isArray(value) && value.length > 1) {
    return { present: true, token: null, valid: false };
  }

  const raw = Array.isArray(value) ? value[0] : value;

  if (raw === undefined || raw === null) {
    return { present: false, token: null, valid: true };
  }

  if (typeof raw !== 'string') {
    return { present: true, token: null, valid: false };
  }

  const token = raw.trim();
  if (
    !token ||
    token.length > SUPPORT_ACCESS_TOKEN_MAX_LENGTH ||
    /[\u0000-\u001f\u007f]/.test(token)
  ) {
    return { present: true, token: null, valid: false };
  }

  return { present: true, token, valid: true };
}

// The API emails a link of the form
//   /support/tickets/<ticketId>#token=<encodedToken>
// Only the fragment is consulted; tokens in query strings are ignored.
export function readSupportTokenFromHash(hash) {
  if (typeof hash !== 'string' || !hash.startsWith('#')) return null;

  let token;
  try {
    token = new URLSearchParams(hash.slice(1)).get('token');
  } catch (error) {
    return null;
  }

  const trimmed = typeof token === 'string' ? token.trim() : '';
  if (
    !trimmed ||
    trimmed.length > SUPPORT_ACCESS_TOKEN_MAX_LENGTH ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return null;
  }

  return trimmed;
}

export function getSupportStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch (error) {
    return null;
  }
}

function readTokenStore(storage, now = Date.now()) {
  if (!storage) return {};

  let parsed;
  try {
    parsed = JSON.parse(storage.getItem(SUPPORT_TOKEN_STORAGE_KEY) || '{}');
  } catch (error) {
    return {};
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }

  const store = {};
  for (const [ticketId, entry] of Object.entries(parsed)) {
    if (!isObjectId(ticketId) || !entry || typeof entry !== 'object') continue;
    const token = typeof entry.token === 'string' ? entry.token : '';
    const expiresAt = Number(entry.expiresAt);
    if (
      !token ||
      token.length > SUPPORT_ACCESS_TOKEN_MAX_LENGTH ||
      /[\u0000-\u001f\u007f]/.test(token) ||
      !Number.isFinite(expiresAt) ||
      expiresAt <= now
    ) {
      continue;
    }
    store[ticketId] = { token, expiresAt };
  }

  return store;
}

export function saveSupportAccessToken(
  storage,
  ticketId,
  grant = {},
  now = Date.now()
) {
  if (!storage || !isObjectId(ticketId)) return false;

  const token = typeof grant?.accessToken === 'string' ? grant.accessToken.trim() : '';
  if (
    !token ||
    token.length > SUPPORT_ACCESS_TOKEN_MAX_LENGTH ||
    /[\u0000-\u001f\u007f]/.test(token)
  ) {
    return false;
  }

  // Trust the API expiry when present, but never extend a token further than
  // the 30-day validity window from now.
  const suppliedExpiry = Date.parse(String(grant?.accessTokenExpiresAt || ''));
  let expiresAt = Number.isFinite(suppliedExpiry)
    ? suppliedExpiry
    : now + SUPPORT_TOKEN_TTL_MS;
  expiresAt = Math.min(expiresAt, now + SUPPORT_TOKEN_TTL_MS);
  if (!(expiresAt > now)) return false;

  const store = readTokenStore(storage, now);
  store[ticketId] = { token, expiresAt };

  try {
    storage.setItem(SUPPORT_TOKEN_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch (error) {
    return false;
  }
}

export function loadSupportAccessToken(storage, ticketId, now = Date.now()) {
  if (!storage || !isObjectId(ticketId)) return null;

  const store = readTokenStore(storage, now);
  return store[ticketId]?.token || null;
}

export function forgetSupportAccessToken(storage, ticketId, now = Date.now()) {
  if (!storage || !isObjectId(ticketId)) return;

  const store = readTokenStore(storage, now);
  if (!Object.prototype.hasOwnProperty.call(store, ticketId)) return;

  delete store[ticketId];
  try {
    if (Object.keys(store).length === 0) {
      storage.removeItem(SUPPORT_TOKEN_STORAGE_KEY);
    } else {
      storage.setItem(SUPPORT_TOKEN_STORAGE_KEY, JSON.stringify(store));
    }
  } catch (error) {
    // Storage can be unavailable in private modes; the ticket still opens
    // through the email link or an account session.
  }
}

const SUPPORT_ERROR_COPY = Object.freeze({
  notFound: {
    kind: 'not-found',
    title: 'We couldn’t open this ticket',
    message:
      'This support ticket was not found, or the private access link has expired. Access links are valid for 30 days. Start a new request, or sign in if the ticket is linked to your account.',
  },
  closed: {
    kind: 'closed',
    title: 'This ticket is closed',
    message:
      'This support ticket has been closed, so it can no longer receive replies. Start a new support request if you still need help.',
  },
  rateLimited: {
    kind: 'rate-limited',
    title: 'Too many requests',
    message:
      'You’ve reached the support request limit. Please wait a little and try again.',
  },
  unauthorized: {
    kind: 'unauthorized',
    title: 'Please sign in again',
    message: 'Your session has ended. Sign in again to open this support ticket.',
  },
  error: {
    kind: 'error',
    title: 'Something went wrong',
    message: 'We could not complete that request. Please try again.',
  },
});

export function supportErrorDetails(error) {
  const status = Number.isInteger(error?.status) ? error.status : 0;
  const errorCode =
    typeof error?.errorCode === 'string' ? error.errorCode : '';
  const message = typeof error?.message === 'string' ? error.message.trim() : '';

  if (status === 404 || errorCode === 'SUPPORT_TICKET_NOT_FOUND') {
    return {
      ...SUPPORT_ERROR_COPY.notFound,
      status: 404,
      errorCode: 'SUPPORT_TICKET_NOT_FOUND',
    };
  }

  if (status === 409 || errorCode === 'SUPPORT_TICKET_CLOSED') {
    return {
      ...SUPPORT_ERROR_COPY.closed,
      status: 409,
      errorCode: 'SUPPORT_TICKET_CLOSED',
    };
  }

  if (
    status === 429 ||
    errorCode === 'SUPPORT_RATE_LIMITED' ||
    errorCode === 'RATE_LIMITED'
  ) {
    return {
      ...SUPPORT_ERROR_COPY.rateLimited,
      status: 429,
      errorCode: 'SUPPORT_RATE_LIMITED',
    };
  }

  if (status === 401) {
    return { ...SUPPORT_ERROR_COPY.unauthorized, status, errorCode };
  }

  if (status === 400) {
    return {
      kind: 'validation',
      title: 'Please check your details',
      message: message || 'Check your details and try again.',
      status,
      errorCode,
    };
  }

  return {
    ...SUPPORT_ERROR_COPY.error,
    message: message || SUPPORT_ERROR_COPY.error.message,
    status,
    errorCode,
  };
}

const SUPPORT_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
});

export function formatSupportDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${SUPPORT_DATE_FORMATTER.format(date)} UTC`;
}
