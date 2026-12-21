// Client-safe admin export-centre helpers.
//
// The API's exporter catalogue lists accessible kinds but deliberately omits
// the Joi filter schemas. The capabilities below mirror the registered
// exporters (audit, accounting and operations.*) so the create form can still
// be driven by server-authoritative kind discovery without sending unknown
// fields to the API.

import { accountingExportFilterFields } from './accounting-exports.js';
import {
  AUDIT_FILTER_RESOURCE_TYPES,
  formatRecoveryDateTime,
  isObjectId,
  resourceTypeLabel,
} from './recovery.js';

export const EXPORT_PAGE_SIZE = 25;
export const EXPORT_MAX_PAGE_SIZE = 100;

export const EXPORT_STATUSES = Object.freeze([
  'queued',
  'processing',
  'completed',
  'failed',
  'expired',
]);

export const EXPORT_STATUS_LABELS = Object.freeze({
  queued: 'Queued',
  processing: 'Processing',
  completed: 'Completed',
  failed: 'Failed',
  expired: 'Expired',
});

export const EXPORT_STATUS_TONES = Object.freeze({
  queued: 'neutral',
  processing: 'warning',
  completed: 'positive',
  failed: 'danger',
  expired: 'neutral',
});

export const EXPORT_FORMATS = Object.freeze(['csv', 'jsonl']);

export const EXPORT_FORMAT_LABELS = Object.freeze({
  csv: 'CSV',
  jsonl: 'JSON Lines',
});

export const GENERAL_EXPORT_KINDS = Object.freeze([
  'audit.events',
  'operations.bookings',
  'operations.payments',
  'operations.payouts',
  'operations.people',
  'operations.reviews',
]);

export const ACCOUNTING_EXPORT_KINDS = Object.freeze([
  'accounting.ledger',
  'accounting.invoices',
  'accounting.credit-notes',
]);

export const EXPORT_KIND_LABELS = Object.freeze({
  'audit.events': 'Audit events',
  'operations.bookings': 'Bookings',
  'operations.payments': 'Payments',
  'operations.payouts': 'Payouts',
  'operations.people': 'People',
  'operations.reviews': 'Reviews',
  'accounting.ledger': 'Ledger entries',
  'accounting.invoices': 'Invoices',
  'accounting.credit-notes': 'Credit notes',
});

function optionList(values, labels = {}) {
  return values.map((value) => ({
    value: String(value),
    label: labels[value] || String(value),
  }));
}

function field(key, type, label, extra = {}) {
  return Object.freeze({
    key,
    type,
    label,
    ...(type === 'date'
      ? {
          hint:
            extra.edge === 'end'
              ? 'Inclusive end of the date range (UTC).'
              : 'Inclusive start of the date range (UTC).',
        }
      : {}),
    ...extra,
  });
}

const FROM_FILTER = field('from', 'date', 'From date', {
  edge: 'start',
  invalidMessage: 'Choose a valid start date',
});
const TO_FILTER = field('to', 'date', 'To date', {
  edge: 'end',
  invalidMessage: 'Choose a valid end date',
});
const CURRENCY_FILTER = field('currency', 'select', 'Currency', {
  options: optionList(['USD', 'ZiG']),
  anyLabel: 'All currencies',
  invalidMessage: 'Choose USD or ZiG',
});
const OBJECT_ID_HINT = 'Enter a 24-character hexadecimal ObjectId';

function objectIdFilter(key, label) {
  return field(key, 'objectId', label, {
    hint: OBJECT_ID_HINT,
    invalidMessage: 'Enter a valid 24-character hexadecimal ObjectId',
  });
}

const OPERATION_FILTERS = Object.freeze({
  'operations.bookings': Object.freeze([
    FROM_FILTER,
    TO_FILTER,
    field('status', 'select', 'Booking status', {
      options: optionList(
        ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'],
        {
          pending: 'Pending',
          confirmed: 'Confirmed',
          completed: 'Completed',
          cancelled: 'Cancelled',
          'no-show': 'No-show',
        }
      ),
      anyLabel: 'All booking statuses',
      invalidMessage: 'Choose a valid booking status',
    }),
    field('paymentStatus', 'select', 'Payment status', {
      options: optionList(
        [
          'unpaid',
          'requires_payment',
          'deposit_paid',
          'paid',
          'failed',
          'refunded',
          'partially_refunded',
        ],
        {
          unpaid: 'Unpaid',
          requires_payment: 'Requires payment',
          deposit_paid: 'Deposit paid',
          paid: 'Paid',
          failed: 'Failed',
          refunded: 'Refunded',
          partially_refunded: 'Partially refunded',
        }
      ),
      anyLabel: 'All payment statuses',
      invalidMessage: 'Choose a valid payment status',
    }),
    field('refundStatus', 'select', 'Refund status', {
      options: optionList(['none', 'pending', 'refunded', 'failed'], {
        none: 'None',
        pending: 'Pending',
        refunded: 'Refunded',
        failed: 'Failed',
      }),
      anyLabel: 'All refund statuses',
      invalidMessage: 'Choose a valid refund status',
    }),
    CURRENCY_FILTER,
    objectIdFilter('tour', 'Tour ID'),
    objectIdFilter('user', 'User ID'),
    field('departureFrom', 'date', 'Departure from', { edge: 'start' }),
    field('departureTo', 'date', 'Departure to', { edge: 'end' }),
  ]),
  'operations.payments': Object.freeze([
    FROM_FILTER,
    TO_FILTER,
    field('status', 'select', 'Payment status', {
      options: optionList(
        [
          'requires_payment',
          'requires_action',
          'processing',
          'requires_capture',
          'succeeded',
          'failed',
          'cancelled',
          'partially_refunded',
          'refunded',
        ],
        {
          requires_payment: 'Requires payment',
          requires_action: 'Requires action',
          processing: 'Processing',
          requires_capture: 'Requires capture',
          succeeded: 'Succeeded',
          failed: 'Failed',
          cancelled: 'Cancelled',
          partially_refunded: 'Partially refunded',
          refunded: 'Refunded',
        }
      ),
      anyLabel: 'All payment statuses',
      invalidMessage: 'Choose a valid payment status',
    }),
    field('provider', 'select', 'Provider', {
      options: optionList(['stripe', 'paynow'], {
        stripe: 'Stripe',
        paynow: 'Paynow',
      }),
      anyLabel: 'All providers',
      invalidMessage: 'Choose a valid provider',
    }),
    field('method', 'select', 'Payment method', {
      options: optionList(
        ['card', 'ecocash', 'onemoney', 'innbucks', 'paynow', 'other'],
        {
          card: 'Card',
          ecocash: 'EcoCash',
          onemoney: 'OneMoney',
          innbucks: 'InnBucks',
          paynow: 'Paynow web checkout',
          other: 'Other',
        }
      ),
      anyLabel: 'All payment methods',
      invalidMessage: 'Choose a valid payment method',
    }),
    field('currency', 'select', 'Currency', {
      options: optionList(['USD', 'ZiG']),
      anyLabel: 'All currencies',
      invalidMessage: 'Choose USD or ZiG',
    }),
    field('purpose', 'select', 'Purpose', {
      options: optionList(['full', 'deposit', 'balance'], {
        full: 'Full payment',
        deposit: 'Deposit',
        balance: 'Balance',
      }),
      anyLabel: 'All purposes',
      invalidMessage: 'Choose a valid payment purpose',
    }),
    objectIdFilter('booking', 'Booking ID'),
    objectIdFilter('user', 'User ID'),
  ]),
  'operations.payouts': Object.freeze([
    FROM_FILTER,
    TO_FILTER,
    field('status', 'select', 'Payout status', {
      options: optionList(['pending', 'processing', 'paid', 'failed'], {
        pending: 'Pending',
        processing: 'Processing',
        paid: 'Paid',
        failed: 'Failed',
      }),
      anyLabel: 'All payout statuses',
      invalidMessage: 'Choose a valid payout status',
    }),
    field('provider', 'select', 'Provider', {
      options: optionList(['stripe_connect', 'paynow', 'manual'], {
        stripe_connect: 'Stripe Connect',
        paynow: 'Paynow',
        manual: 'Manual',
      }),
      anyLabel: 'All providers',
      invalidMessage: 'Choose a valid provider',
    }),
    field('currency', 'select', 'Currency', {
      options: optionList(['USD', 'ZiG']),
      anyLabel: 'All currencies',
      invalidMessage: 'Choose USD or ZiG',
    }),
    objectIdFilter('recipient', 'Recipient ID'),
    objectIdFilter('booking', 'Booking ID'),
  ]),
  'operations.people': Object.freeze([
    FROM_FILTER,
    TO_FILTER,
    field('role', 'text', 'Role', {
      maxLength: 64,
      hint: 'A role key such as admin or user.',
      invalidMessage: 'Role must be 64 characters or fewer',
    }),
    field('active', 'select', 'Active', {
      options: optionList(['true', 'false'], { true: 'Yes', false: 'No' }),
      anyLabel: 'Any',
      invalidMessage: 'Choose yes or no',
    }),
    field('isEmailVerified', 'select', 'Email verified', {
      options: optionList(['true', 'false'], { true: 'Yes', false: 'No' }),
      anyLabel: 'Any',
      invalidMessage: 'Choose yes or no',
    }),
  ]),
  'operations.reviews': Object.freeze([
    FROM_FILTER,
    TO_FILTER,
    field('status', 'select', 'Review status', {
      options: optionList(['published', 'flagged', 'hidden'], {
        published: 'Published',
        flagged: 'Flagged',
        hidden: 'Hidden',
      }),
      anyLabel: 'All review statuses',
      invalidMessage: 'Choose a valid review status',
    }),
    field('rating', 'select', 'Rating', {
      options: optionList(['1', '2', '3', '4', '5']),
      anyLabel: 'Any rating',
      invalidMessage: 'Choose a rating from 1 to 5',
    }),
    field('minRating', 'select', 'Minimum rating', {
      options: optionList(['1', '2', '3', '4', '5']),
      anyLabel: 'Any minimum',
      invalidMessage: 'Choose a rating from 1 to 5',
    }),
    field('maxRating', 'select', 'Maximum rating', {
      options: optionList(['1', '2', '3', '4', '5']),
      anyLabel: 'Any maximum',
      invalidMessage: 'Choose a rating from 1 to 5',
    }),
    objectIdFilter('tour', 'Tour ID'),
    objectIdFilter('attraction', 'Attraction ID'),
    objectIdFilter('user', 'User ID'),
  ]),
  'audit.events': Object.freeze([
    FROM_FILTER,
    TO_FILTER,
    field('action', 'text', 'Action', {
      maxLength: 120,
      hint: 'An exact audit action such as booking.confirmed.',
      invalidMessage: 'Action must be 120 characters or fewer',
    }),
    field('resourceType', 'select', 'Resource type', {
      options: AUDIT_FILTER_RESOURCE_TYPES.map((type) => ({
        value: type,
        label: resourceTypeLabel(type),
      })),
      anyLabel: 'All resource types',
      invalidMessage: 'Choose a valid audit resource type',
    }),
    objectIdFilter('actorId', 'Actor ID'),
    objectIdFilter('resourceId', 'Resource ID'),
  ]),
});

export function exportFilterFields(kind) {
  if (typeof kind === 'string' && kind.startsWith('accounting.')) {
    return accountingExportFilterFields(kind);
  }

  return OPERATION_FILTERS[kind] || [];
}

export function exportKindLabel(kind) {
  return (
    EXPORT_KIND_LABELS[kind] ||
    (typeof kind === 'string' && kind ? kind : 'Export')
  );
}

export function exportFormatLabel(format) {
  return (
    EXPORT_FORMAT_LABELS[format] ||
    (typeof format === 'string' && format ? format.toUpperCase() : 'Export')
  );
}

export function exportStatusLabel(status) {
  return EXPORT_STATUS_LABELS[status] || status || 'Export';
}

export function exportStatusTone(status) {
  return EXPORT_STATUS_TONES[status] || 'neutral';
}

export function exportDownloadUrl(exportId) {
  return `/api/admin/exports/${encodeURIComponent(exportId)}/download`;
}

export function formatExportDate(value) {
  return formatRecoveryDateTime(value);
}

export function formatExportFileSize(value) {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let size = bytes / 1024;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }
  const rounded = size >= 10 ? Math.round(size) : Math.round(size * 10) / 10;
  return `${rounded} ${units[index]}`;
}

const EXPORT_ERROR_MESSAGES = Object.freeze({
  UNKNOWN_EXPORT_KIND: 'That export kind is not available. Choose one from the catalogue.',
  UNSUPPORTED_EXPORT_FORMAT: 'This export kind does not support that file format.',
  INVALID_EXPORT_FILTERS: 'These filters are not valid for the selected export kind.',
  EXPORT_NOT_FOUND: 'That export no longer exists. Refresh the list and try again.',
  PERMISSION_DENIED: 'You do not have permission to export this data.',
  EXPORT_ROW_LIMIT:
    'This export matched more rows than the configured limit. Narrow the filters and try again.',
  EXPORT_NOT_READY:
    'This export is not ready to download yet. Refresh after it completes.',
  EXPORT_EXPIRED: 'This export has expired. Create a new export to download it again.',
  EXPORT_FILE_MISSING: 'The export file is no longer available. Create a new export.',
  VALIDATION_ERROR: 'Check the highlighted fields and try again.',
  IDEMPOTENCY_KEY_REUSED:
    'This export request was already used with different details. Submit it again.',
  IDEMPOTENCY_IN_PROGRESS:
    'An export request with these details is still in progress. Refresh the list shortly.',
  IDEMPOTENCY_KEY_INVALID:
    'The export request could not be identified. Please try again.',
});

export function exportErrorMessage(errorCode, fallback) {
  return (
    EXPORT_ERROR_MESSAGES[errorCode] ||
    fallback ||
    'We could not complete that export request. Please try again.'
  );
}

export function normalizeExporter(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const formats = Array.isArray(source.formats)
    ? source.formats.filter(
        (format) => typeof format === 'string' && EXPORT_FORMATS.includes(format)
      )
    : [];

  return {
    kind: typeof source.kind === 'string' ? source.kind : '',
    permission: typeof source.permission === 'string' ? source.permission : null,
    readPermission:
      typeof source.readPermission === 'string' ? source.readPermission : null,
    formats,
    description:
      typeof source.description === 'string' ? source.description : '',
    schemaVersion:
      Number.isInteger(source.schemaVersion) && source.schemaVersion > 0
        ? source.schemaVersion
        : 1,
  };
}

function entityId(value) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value !== 'object') return '';
  if (typeof value.toHexString === 'function') {
    const hex = value.toHexString();
    if (typeof hex === 'string' && hex) return hex.trim();
  }
  const id = value.id !== undefined && value.id !== null ? value.id : value._id;
  if (id && id !== value) return entityId(id);
  if (id && typeof id.toString === 'function') {
    const text = id.toString();
    return text === '[object Object]' ? '' : text.trim();
  }
  return '';
}

function nullableText(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text || null;
}

function nullableDate(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function normalizeExportJob(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const requestedBy =
    source.requestedBy && typeof source.requestedBy === 'object'
      ? source.requestedBy
      : {};

  return {
    id: entityId(source),
    kind: typeof source.kind === 'string' ? source.kind : '',
    format: typeof source.format === 'string' && source.format ? source.format : 'csv',
    filters:
      source.filters && typeof source.filters === 'object'
        ? { ...source.filters }
        : {},
    requestedBy: {
      id: entityId(source.requestedBy),
      username: nullableText(requestedBy.username),
      email: nullableText(requestedBy.email),
      role: nullableText(requestedBy.role),
    },
    status: typeof source.status === 'string' && source.status ? source.status : 'queued',
    rowCount: Number.isFinite(Number(source.rowCount)) ? Number(source.rowCount) : 0,
    fileName: nullableText(source.fileName),
    contentType: nullableText(source.contentType),
    fileSize: Number.isFinite(Number(source.fileSize)) ? Number(source.fileSize) : 0,
    checksum: nullableText(source.checksum),
    error: nullableText(source.error),
    requestId: nullableText(source.requestId),
    startedAt: nullableDate(source.startedAt),
    finishedAt: nullableDate(source.finishedAt),
    expiresAt: nullableDate(source.expiresAt),
    expiredAt: nullableDate(source.expiredAt),
    createdAt: nullableDate(source.createdAt),
    updatedAt: nullableDate(source.updatedAt),
  };
}

export function exportRequestedByLabel(job) {
  const requestedBy = job?.requestedBy || {};
  if (requestedBy.username) return requestedBy.username;
  if (requestedBy.email) return requestedBy.email;
  if (requestedBy.id) {
    return `User ${String(requestedBy.id).slice(-8).toUpperCase()}`;
  }
  if (requestedBy.role) return requestedBy.role;
  return 'Unknown requester';
}

export function exportFilterEntries(kind, filters) {
  const source = filters && typeof filters === 'object' ? filters : {};
  const fields = exportFilterFields(kind);
  const known = new Set(fields.map((entry) => entry.key));
  const entries = [];

  for (const entry of fields) {
    const raw = source[entry.key];
    if (raw === undefined || raw === null || raw === '') continue;
    const text = typeof raw === 'string' ? raw : String(raw);

    if (entry.type === 'select') {
      const option = (entry.options || []).find((item) => item.value === text);
      entries.push({
        key: entry.key,
        label: entry.label,
        value: option ? option.label : text,
      });
    } else if (entry.type === 'date') {
      entries.push({
        key: entry.key,
        label: entry.label,
        value: formatExportDate(text) || text,
      });
    } else {
      entries.push({ key: entry.key, label: entry.label, value: text });
    }
  }

  for (const [key, raw] of Object.entries(source)) {
    if (known.has(key) || raw === undefined || raw === null || raw === '') continue;
    entries.push({
      key,
      label: key,
      value: typeof raw === 'string' ? raw : JSON.stringify(raw),
    });
  }

  return entries;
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

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export function isExportId(value) {
  return typeof value === 'string' && isObjectId(value);
}

export function validateExportListQuery(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const value = { page: 1, limit: EXPORT_PAGE_SIZE };
  const status =
    typeof firstQuery(source.status) === 'string'
      ? firstQuery(source.status).trim()
      : '';
  const kind =
    typeof firstQuery(source.kind) === 'string'
      ? firstQuery(source.kind).trim()
      : '';
  const requestedBy =
    typeof firstQuery(source.requestedBy) === 'string'
      ? firstQuery(source.requestedBy).trim()
      : '';

  if (status) {
    if (EXPORT_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Choose a valid export status';
  }

  if (kind) {
    if (kind.length > 100) errors.kind = 'Kind must be 100 characters or fewer';
    else value.kind = kind;
  }

  if (requestedBy) {
    if (isObjectId(requestedBy)) value.requestedBy = requestedBy;
    else errors.requestedBy = 'Enter a valid requester id (24 hexadecimal characters)';
  }

  const page = firstQuery(source.page) === undefined || firstQuery(source.page) === ''
    ? 1
    : parseInteger(firstQuery(source.page));
  const limit = firstQuery(source.limit) === undefined || firstQuery(source.limit) === ''
    ? EXPORT_PAGE_SIZE
    : parseInteger(firstQuery(source.limit));

  if (!Number.isInteger(page) || page < 1) errors.page = 'Choose a valid page';
  if (!Number.isInteger(limit) || limit < 1 || limit > EXPORT_MAX_PAGE_SIZE) {
    errors.limit = `Choose between 1 and ${EXPORT_MAX_PAGE_SIZE} items per page`;
  }
  if (!errors.page) value.page = page;
  if (!errors.limit) value.limit = limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function buildExportListQuery(value = {}) {
  const source = value && typeof value === 'object' ? value : {};
  const params = new URLSearchParams({
    page: String(Number(source.page) || 1),
    limit: String(Number(source.limit) || EXPORT_PAGE_SIZE),
  });
  for (const key of ['status', 'kind', 'requestedBy']) {
    if (source[key]) params.set(key, String(source[key]));
  }
  return params.toString();
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_TIME =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

function isCalendarDate(value) {
  if (typeof value !== 'string' || !DATE_ONLY.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function expandDateBound(value, edge) {
  if (isCalendarDate(value)) {
    return `${value}T${edge === 'end' ? '23:59:59.999' : '00:00:00.000'}Z`;
  }
  if (typeof value === 'string' && ISO_DATE_TIME.test(value)) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return null;
}

function validateFilters(kind, rawFilters, errors, errorCodes) {
  const filters = {};
  const fields = exportFilterFields(kind);

  if (
    rawFilters !== undefined &&
    rawFilters !== null &&
    (typeof rawFilters !== 'object' || Array.isArray(rawFilters))
  ) {
    errors.filters = 'Filters must be an object';
    errorCodes.add('INVALID_EXPORT_FILTERS');
    return filters;
  }

  const source =
    rawFilters && typeof rawFilters === 'object' ? rawFilters : {};

  for (const entry of fields) {
    const raw = source[entry.key];
    if (raw === undefined || raw === null || raw === '') continue;
    const invalid = (message) => {
      errors[entry.key] = message || entry.invalidMessage || 'Enter a valid value';
      errorCodes.add('INVALID_EXPORT_FILTERS');
    };

    if (entry.type === 'date') {
      const text = typeof raw === 'string' ? raw.trim() : '';
      const expanded = text ? expandDateBound(text, entry.edge) : null;
      if (expanded) filters[entry.key] = expanded;
      else invalid(entry.invalidMessage);
      continue;
    }

    if (entry.type === 'select') {
      const text = typeof raw === 'string' ? raw.trim() : String(raw);
      if ((entry.options || []).some((option) => option.value === text)) {
        filters[entry.key] = text;
      } else {
        invalid(entry.invalidMessage);
      }
      continue;
    }

    if (entry.type === 'objectId') {
      const text = typeof raw === 'string' ? raw.trim() : '';
      if (isObjectId(text)) filters[entry.key] = text;
      else invalid(entry.invalidMessage);
      continue;
    }

    if (entry.type === 'text') {
      const text = typeof raw === 'string' ? raw.trim() : '';
      if (typeof raw !== 'string') invalid(entry.invalidMessage);
      else if (entry.maxLength && text.length > entry.maxLength) invalid(entry.invalidMessage);
      else if (text) filters[entry.key] = text;
      continue;
    }
  }

  if (
    filters.from &&
    filters.to &&
    Date.parse(filters.from) >= Date.parse(filters.to)
  ) {
    errors.to = 'The end date must be after the start date';
    errorCodes.add('INVALID_EXPORT_FILTERS');
    delete filters.to;
  }

  if (
    filters.departureFrom &&
    filters.departureTo &&
    Date.parse(filters.departureFrom) >= Date.parse(filters.departureTo)
  ) {
    errors.departureTo = 'departureFrom must be before departureTo';
    errorCodes.add('INVALID_EXPORT_FILTERS');
  }

  if (kind === 'operations.reviews') {
    if (
      filters.minRating &&
      filters.maxRating &&
      Number(filters.minRating) > Number(filters.maxRating)
    ) {
      errors.maxRating = 'minRating must not exceed maxRating';
      errorCodes.add('INVALID_EXPORT_FILTERS');
    }
    if (
      filters.rating &&
      (filters.minRating || filters.maxRating)
    ) {
      errors.rating = 'rating cannot be combined with minRating or maxRating';
      errorCodes.add('INVALID_EXPORT_FILTERS');
    }
  }

  return filters;
}

export function validateCreateExportInput(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const errorCodes = new Set();
  const value = {};
  const kind = typeof source.kind === 'string' ? source.kind.trim() : '';
  const format = typeof source.format === 'string' && source.format.trim()
    ? source.format.trim()
    : 'csv';

  if (!kind) errors.kind = 'Choose an export kind';
  else if (kind.length > 100) errors.kind = 'Kind must be 100 characters or fewer';
  else value.kind = kind;

  if (!EXPORT_FORMATS.includes(format)) {
    errors.format = 'Choose CSV or JSON Lines';
    errorCodes.add('UNSUPPORTED_EXPORT_FORMAT');
  } else {
    value.format = format;
  }

  const filters = value.kind
    ? validateFilters(value.kind, source.filters, errors, errorCodes)
    : {};
  if (value.kind) value.filters = filters;

  let errorCode = null;
  for (const candidate of [
    'UNKNOWN_EXPORT_KIND',
    'UNSUPPORTED_EXPORT_FORMAT',
    'INVALID_EXPORT_FILTERS',
  ]) {
    if (errorCodes.has(candidate)) {
      errorCode = candidate;
      break;
    }
  }

  const valid = Object.keys(errors).length === 0;
  if (!valid && !errorCode) errorCode = 'VALIDATION_ERROR';

  return { valid, errors, value, errorCode };
}
