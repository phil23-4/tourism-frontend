// Accounting export helpers shared by the admin BFF and browser UI.
//
// The API owns export jobs (queued, processing, completed, failed, expired),
// their generated files and the exporter catalogue. Its catalogue endpoint
// deliberately does not expose the per-kind filter schema, so the capabilities
// below mirror `services/exports/accounting.exporter.js` on the API. These
// helpers validate list/create input before it reaches the API, build request
// payloads, normalise either serialized (`id`) or raw Mongoose (`_id`) export
// jobs, and present export state consistently across the admin.

import {
  LEDGER_ACCOUNTS,
  LEDGER_ACCOUNT_LABELS,
  LEDGER_TYPES,
  LEDGER_TYPE_LABELS,
  formatFinanceDateTime,
} from './finance.js';
import {
  CREDIT_NOTE_STATUS_LABELS,
  INVOICE_STATUS_LABELS,
} from './invoices.js';

export const ACCOUNTING_EXPORT_PAGE_SIZE = 25;
export const ACCOUNTING_EXPORT_MAX_PAGE_SIZE = 100;

export const ACCOUNTING_EXPORT_OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export const ACCOUNTING_EXPORT_KINDS = Object.freeze([
  'accounting.ledger',
  'accounting.invoices',
  'accounting.credit-notes',
]);

export const ACCOUNTING_EXPORT_FORMATS = Object.freeze(['csv', 'jsonl']);

export const ACCOUNTING_EXPORT_STATUSES = Object.freeze([
  'queued',
  'processing',
  'completed',
  'failed',
  'expired',
]);

export const ACCOUNTING_EXPORT_CURRENCIES = Object.freeze(['USD', 'ZiG']);

export const ACCOUNTING_LEDGER_TYPES = LEDGER_TYPES;
export const ACCOUNTING_LEDGER_ACCOUNTS = LEDGER_ACCOUNTS;

export const ACCOUNTING_INVOICE_STATUSES = Object.freeze([
  'issued',
  'partially_credited',
  'credited',
  'paid',
  'void',
]);

export const ACCOUNTING_CREDIT_NOTE_STATUSES = Object.freeze([
  'issued',
  'void',
]);

export const ACCOUNTING_EXPORT_KIND_LABELS = Object.freeze({
  'accounting.ledger': 'Ledger entries',
  'accounting.invoices': 'Invoices',
  'accounting.credit-notes': 'Credit notes',
});

export const ACCOUNTING_EXPORT_FORMAT_LABELS = Object.freeze({
  csv: 'CSV',
  jsonl: 'JSON Lines',
});

export const ACCOUNTING_EXPORT_STATUS_LABELS = Object.freeze({
  queued: 'Queued',
  processing: 'Processing',
  completed: 'Completed',
  failed: 'Failed',
  expired: 'Expired',
});

export const ACCOUNTING_EXPORT_STATUS_TONES = Object.freeze({
  queued: 'neutral',
  processing: 'warning',
  completed: 'positive',
  failed: 'danger',
  expired: 'neutral',
});

function optionList(values, labels) {
  return Object.freeze(
    values.map((value) =>
      Object.freeze({ value, label: labels[value] || value })
    )
  );
}

const CURRENCY_OPTIONS = optionList(ACCOUNTING_EXPORT_CURRENCIES, {
  USD: 'USD',
  ZiG: 'ZiG',
});

const LEDGER_TYPE_OPTIONS = optionList(
  ACCOUNTING_LEDGER_TYPES,
  LEDGER_TYPE_LABELS
);

const LEDGER_ACCOUNT_OPTIONS = optionList(
  ACCOUNTING_LEDGER_ACCOUNTS,
  LEDGER_ACCOUNT_LABELS
);

const INVOICE_STATUS_OPTIONS = optionList(
  ACCOUNTING_INVOICE_STATUSES,
  INVOICE_STATUS_LABELS
);

const CREDIT_NOTE_STATUS_OPTIONS = optionList(
  ACCOUNTING_CREDIT_NOTE_STATUSES,
  CREDIT_NOTE_STATUS_LABELS
);

function filterField(key, type, label, extra = {}) {
  return Object.freeze({ key, type, label, ...extra });
}

const FROM_FILTER = filterField('from', 'date', 'From date', {
  hint: 'Inclusive start of the date range (UTC).',
  invalidMessage: 'Choose a valid start date',
  edge: 'start',
});

const TO_FILTER = filterField('to', 'date', 'To date', {
  hint: 'Inclusive end of the date range (UTC).',
  invalidMessage: 'Choose a valid end date',
  edge: 'end',
});

const CURRENCY_FILTER = filterField('currency', 'select', 'Currency', {
  options: CURRENCY_OPTIONS,
  anyLabel: 'All currencies',
  invalidMessage: 'Choose USD or ZiG',
});

const LEDGER_TYPE_FILTER = filterField('type', 'select', 'Entry type', {
  options: LEDGER_TYPE_OPTIONS,
  anyLabel: 'All entry types',
  invalidMessage: 'Choose a valid ledger entry type',
});

const LEDGER_ACCOUNT_FILTER = filterField('account', 'select', 'Account', {
  options: LEDGER_ACCOUNT_OPTIONS,
  anyLabel: 'All accounts',
  invalidMessage: 'Choose a valid ledger account',
});

const INVOICE_STATUS_FILTER = filterField('status', 'select', 'Status', {
  options: INVOICE_STATUS_OPTIONS,
  anyLabel: 'All invoice statuses',
  invalidMessage: 'Choose a valid invoice status',
});

const CREDIT_NOTE_STATUS_FILTER = filterField('status', 'select', 'Status', {
  options: CREDIT_NOTE_STATUS_OPTIONS,
  anyLabel: 'All credit-note statuses',
  invalidMessage: 'Choose a valid credit note status',
});

// Filter capabilities per exporter kind. Keep this in step with the API's
// accounting exporter definitions; the catalogue response has no schema.
export const ACCOUNTING_EXPORT_FILTER_CAPABILITIES = Object.freeze({
  'accounting.ledger': Object.freeze({
    kind: 'accounting.ledger',
    fields: Object.freeze([
      FROM_FILTER,
      TO_FILTER,
      CURRENCY_FILTER,
      LEDGER_TYPE_FILTER,
      LEDGER_ACCOUNT_FILTER,
    ]),
  }),
  'accounting.invoices': Object.freeze({
    kind: 'accounting.invoices',
    fields: Object.freeze([
      FROM_FILTER,
      TO_FILTER,
      CURRENCY_FILTER,
      INVOICE_STATUS_FILTER,
    ]),
  }),
  'accounting.credit-notes': Object.freeze({
    kind: 'accounting.credit-notes',
    fields: Object.freeze([
      FROM_FILTER,
      TO_FILTER,
      CURRENCY_FILTER,
      CREDIT_NOTE_STATUS_FILTER,
    ]),
  }),
});

const ACCOUNTING_EXPORT_ERROR_MESSAGES = Object.freeze({
  ACCOUNTING_EXPORT_KIND_INVALID:
    'Only accounting exports can be created here. Choose an accounting exporter from the catalogue.',
  UNKNOWN_EXPORT_KIND:
    'That export kind is not available. Choose an accounting exporter from the catalogue.',
  UNSUPPORTED_EXPORT_FORMAT:
    'This export kind does not support that file format.',
  INVALID_EXPORT_FILTERS:
    'These filters are not valid for the selected export kind.',
  EXPORT_NOT_FOUND:
    'That export no longer exists. Refresh the list and try again.',
  ACCOUNTING_EXPORT_NOT_FOUND:
    'That accounting export no longer exists. Refresh the list and try again.',
  PERMISSION_DENIED: 'You do not have permission to export accounting data.',
  VALIDATION_ERROR: 'Check the highlighted fields and try again.',
  IDEMPOTENCY_KEY_REUSED:
    'This export request was already used with different details. Submit it again.',
  IDEMPOTENCY_IN_PROGRESS:
    'An export request with these details is still in progress. Refresh the list shortly.',
  IDEMPOTENCY_KEY_INVALID:
    'The export request could not be identified. Please try again.',
  EXPORT_NOT_READY:
    'This export is not ready to download yet. Refresh the list after it completes.',
  EXPORT_EXPIRED:
    'This export has expired. Create a new export to download it again.',
  EXPORT_FILE_MISSING:
    'The export file is no longer available. Create a new export.',
});

export function accountingExportKindLabel(kind) {
  return (
    ACCOUNTING_EXPORT_KIND_LABELS[kind] ||
    (typeof kind === 'string' && kind ? kind : 'Accounting export')
  );
}

export function accountingExportFormatLabel(format) {
  return (
    ACCOUNTING_EXPORT_FORMAT_LABELS[format] ||
    (typeof format === 'string' && format ? format.toUpperCase() : 'Export')
  );
}

export function accountingExportStatusLabel(status) {
  return (
    ACCOUNTING_EXPORT_STATUS_LABELS[status] ||
    (typeof status === 'string' && status ? status : 'Export')
  );
}

export function accountingExportStatusTone(status) {
  return ACCOUNTING_EXPORT_STATUS_TONES[status] || 'neutral';
}

export function accountingExportErrorMessage(errorCode, fallback) {
  return (
    ACCOUNTING_EXPORT_ERROR_MESSAGES[errorCode] ||
    fallback ||
    'We could not complete that accounting export request. Please try again.'
  );
}

const EMPTY_FIELDS = Object.freeze([]);

export function accountingExportFilterFields(kind) {
  const capability = ACCOUNTING_EXPORT_FILTER_CAPABILITIES[kind];
  return capability ? capability.fields : EMPTY_FIELDS;
}

export function accountingExportDownloadUrl(exportId) {
  return `/api/admin/accounting/exports/${encodeURIComponent(exportId)}/download`;
}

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

function textOrNull(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text || null;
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

export function isAccountingExportId(value) {
  return (
    typeof value === 'string' &&
    ACCOUNTING_EXPORT_OBJECT_ID_PATTERN.test(value)
  );
}

export function validateAccountingExportListQuery(input = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};
  const value = {};

  const status = trimmedText(firstQueryValue(source.status));

  if (status) {
    if (ACCOUNTING_EXPORT_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Choose a valid export status';
  }

  const kind = trimmedText(firstQueryValue(source.kind));

  if (kind) {
    if (ACCOUNTING_EXPORT_KINDS.includes(kind)) value.kind = kind;
    else errors.kind = 'Choose an accounting export kind';
  }

  const requestedBy = trimmedText(firstQueryValue(source.requestedBy));

  if (requestedBy) {
    if (ACCOUNTING_EXPORT_OBJECT_ID_PATTERN.test(requestedBy)) {
      value.requestedBy = requestedBy;
    } else {
      errors.requestedBy =
        'Enter a valid requester id (24 hexadecimal characters)';
    }
  }

  const page = isBlank(firstQueryValue(source.page))
    ? 1
    : parseInteger(firstQueryValue(source.page));
  const limit = isBlank(firstQueryValue(source.limit))
    ? ACCOUNTING_EXPORT_PAGE_SIZE
    : parseInteger(firstQueryValue(source.limit));

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > ACCOUNTING_EXPORT_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${ACCOUNTING_EXPORT_MAX_PAGE_SIZE} items per page`;
  }

  if (!errors.page) value.page = page;
  if (!errors.limit) value.limit = limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function buildAccountingExportListQuery(value = {}) {
  const source = isPlainObject(value) ? value : {};
  const params = new URLSearchParams();
  const page = Number(source.page) || 1;
  const limit = Number(source.limit) || ACCOUNTING_EXPORT_PAGE_SIZE;

  params.set('page', String(page));
  params.set('limit', String(limit));

  for (const key of ['status', 'kind', 'requestedBy']) {
    if (source[key]) params.set(key, String(source[key]));
  }

  return params.toString();
}

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

function isCalendarDate(value) {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function expandDateBound(value, edge) {
  if (isCalendarDate(value)) {
    return `${value}T${
      edge === 'end' ? '23:59:59.999' : '00:00:00.000'
    }Z`;
  }

  if (typeof value === 'string' && ISO_DATE_TIME_PATTERN.test(value)) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }

  return null;
}

function validateCreateFilters(kind, rawFilters, errors, errorCodes) {
  const filters = {};
  const source = isPlainObject(rawFilters) ? rawFilters : {};

  if (!isBlank(rawFilters) && !isPlainObject(rawFilters)) {
    errors.filters = 'Filters must be an object';
    errorCodes.add('INVALID_EXPORT_FILTERS');
    return filters;
  }

  for (const field of accountingExportFilterFields(kind)) {
    const raw = source[field.key];

    if (isBlank(raw)) continue;

    if (typeof raw !== 'string') {
      errors[field.key] = field.invalidMessage;
      errorCodes.add('INVALID_EXPORT_FILTERS');
      continue;
    }

    const text = raw.trim();

    if (!text) continue;

    if (field.type === 'date') {
      const expanded = expandDateBound(text, field.edge);

      if (!expanded) {
        errors[field.key] = field.invalidMessage;
        errorCodes.add('INVALID_EXPORT_FILTERS');
      } else {
        filters[field.key] = expanded;
      }
      continue;
    }

    const allowed = (field.options || []).some(
      (option) => option.value === text
    );

    if (allowed) {
      filters[field.key] = text;
    } else {
      errors[field.key] = field.invalidMessage;
      errorCodes.add('INVALID_EXPORT_FILTERS');
    }
  }

  if (
    !errors.from &&
    !errors.to &&
    filters.from &&
    filters.to &&
    Date.parse(filters.from) > Date.parse(filters.to)
  ) {
    errors.to = 'The end date must be on or after the start date';
    errorCodes.add('INVALID_EXPORT_FILTERS');
    delete filters.to;
  }

  return filters;
}

export function validateCreateAccountingExportInput(input = {}) {
  const source = isPlainObject(input) ? input : {};
  const errors = {};
  const errorCodes = new Set();
  const value = {};

  const rawKind = trimmedText(source.kind);

  if (!rawKind) {
    errors.kind = 'Choose an accounting export kind';
  } else if (!rawKind.startsWith('accounting.')) {
    errors.kind = 'Only accounting exports can be created here';
    errorCodes.add('ACCOUNTING_EXPORT_KIND_INVALID');
  } else if (!ACCOUNTING_EXPORT_KINDS.includes(rawKind)) {
    errors.kind = 'That accounting export kind is not available';
    errorCodes.add('UNKNOWN_EXPORT_KIND');
  } else {
    value.kind = rawKind;
  }

  const format = trimmedText(source.format) || 'csv';

  if (!ACCOUNTING_EXPORT_FORMATS.includes(format)) {
    errors.format = 'Choose CSV or JSON Lines';
    errorCodes.add('UNSUPPORTED_EXPORT_FORMAT');
  } else {
    value.format = format;
  }

  const filters = value.kind
    ? validateCreateFilters(value.kind, source.filters, errors, errorCodes)
    : {};

  if (value.kind) value.filters = filters;

  let errorCode = null;

  for (const candidate of [
    'ACCOUNTING_EXPORT_KIND_INVALID',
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

// Only send the fields the API understands, dropping empty filter values.
export function buildAccountingExportCreateBody(value = {}) {
  const source = isPlainObject(value) ? value : {};
  const kind = typeof source.kind === 'string' ? source.kind.trim() : '';
  const format =
    typeof source.format === 'string' && source.format.trim()
      ? source.format.trim()
      : 'csv';
  const filters = isPlainObject(source.filters) ? { ...source.filters } : {};

  for (const key of Object.keys(filters)) {
    if (isBlank(filters[key])) delete filters[key];
  }

  return { kind, format, filters };
}

function entityId(value) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value !== 'object') return '';

  // BSON ObjectIds expose a Buffer through `.id`, so prefer their canonical
  // hex form before looking at the `.id`/`._id` fields of wrapped documents.
  if (typeof value.toHexString === 'function') {
    const hex = value.toHexString();
    if (typeof hex === 'string' && hex) return hex.trim();
  }

  const id =
    value.id !== undefined && value.id !== null ? value.id : value._id;

  if (id && id !== value) return entityId(id);

  if (id && typeof id.toString === 'function') {
    const text = id.toString();
    return text === '[object Object]' ? '' : text.trim();
  }

  return '';
}

function dateText(value) {
  if (value === null || value === undefined || value === '') return null;

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return date.toISOString();
}

function finiteNumberOr(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback;

  const number = Number(value);

  return Number.isFinite(number) ? number : fallback;
}

export function normalizeAccountingExporter(raw) {
  const source = isPlainObject(raw) ? raw : {};
  const formats = Array.isArray(source.formats)
    ? source.formats.filter(
        (format) =>
          typeof format === 'string' &&
          ACCOUNTING_EXPORT_FORMATS.includes(format)
      )
    : [];

  return {
    kind: typeof source.kind === 'string' ? source.kind : '',
    permission: textOrNull(source.permission),
    readPermission: textOrNull(source.readPermission),
    formats,
    description:
      typeof source.description === 'string' ? source.description : '',
    schemaVersion:
      Number.isInteger(source.schemaVersion) && source.schemaVersion > 0
        ? source.schemaVersion
        : 1,
  };
}

export function normalizeAccountingExportJob(raw) {
  const source = isPlainObject(raw) ? raw : {};
  const requestedBy = isPlainObject(source.requestedBy)
    ? source.requestedBy
    : {};

  return {
    id: entityId(source),
    kind: typeof source.kind === 'string' ? source.kind : '',
    format:
      typeof source.format === 'string' && source.format
        ? source.format
        : 'csv',
    filters: isPlainObject(source.filters) ? { ...source.filters } : {},
    requestedBy: {
      id: entityId(source.requestedBy),
      username: textOrNull(requestedBy.username),
      email: textOrNull(requestedBy.email),
      role: textOrNull(requestedBy.role),
    },
    status:
      typeof source.status === 'string' && source.status
        ? source.status
        : 'queued',
    rowCount: finiteNumberOr(source.rowCount, 0),
    fileName: textOrNull(source.fileName),
    contentType: textOrNull(source.contentType),
    fileSize: finiteNumberOr(source.fileSize, 0),
    checksum: textOrNull(source.checksum),
    error: textOrNull(source.error),
    requestId: textOrNull(source.requestId),
    startedAt: dateText(source.startedAt),
    finishedAt: dateText(source.finishedAt),
    expiresAt: dateText(source.expiresAt),
    createdAt: dateText(source.createdAt),
    updatedAt: dateText(source.updatedAt),
  };
}

export function accountingExportRequestedByLabel(job) {
  const requestedBy = job?.requestedBy || {};

  if (requestedBy.username) return requestedBy.username;
  if (requestedBy.email) return requestedBy.email;
  if (requestedBy.id) {
    return `User ${String(requestedBy.id).slice(-8).toUpperCase()}`;
  }
  if (requestedBy.role) return requestedBy.role;

  return 'Unknown requester';
}

export function formatAccountingExportDate(value) {
  return formatFinanceDateTime(value);
}

export function formatAccountingExportFileSize(value) {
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

export function accountingExportFilterEntries(kind, filters) {
  const source = isPlainObject(filters) ? filters : {};
  const fields = accountingExportFilterFields(kind);
  const known = new Set(fields.map((field) => field.key));
  const entries = [];

  for (const field of fields) {
    const raw = source[field.key];

    if (isBlank(raw)) continue;

    const text = typeof raw === 'string' ? raw : String(raw);

    if (field.type === 'select') {
      const option = (field.options || []).find(
        (entry) => entry.value === text
      );

      entries.push({
        key: field.key,
        label: field.label,
        value: option ? option.label : text,
      });
    } else if (field.type === 'date') {
      entries.push({
        key: field.key,
        label: field.label,
        value: formatFinanceDateTime(text) || text,
      });
    } else {
      entries.push({ key: field.key, label: field.label, value: text });
    }
  }

  for (const [key, raw] of Object.entries(source)) {
    if (known.has(key) || isBlank(raw)) continue;

    entries.push({
      key,
      label: key,
      value: typeof raw === 'string' ? raw : JSON.stringify(raw),
    });
  }

  return entries;
}
