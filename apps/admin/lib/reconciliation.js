// Settlement reconciliation helpers shared by the admin BFF and browser UI.
//
// The API owns settlement reports, reconciliation runs, exceptions and their
// resolution. These helpers mirror the API validation rules, translate list
// filters and forms into API payloads, normalise either serialized (`id`) or
// raw Mongoose (`_id`) entities, and present reconciliation state consistently
// across the admin.

import { formatFinanceDateTime } from './finance.js';

export const RECONCILIATION_PAGE_SIZE = 25;
export const RECONCILIATION_MAX_PAGE_SIZE = 100;
export const RECONCILIATION_OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
export const RECONCILIATION_CSV_MAX_ROWS = 5000;
export const RECONCILIATION_CSV_MAX_BYTES = 2 * 1024 * 1024;
export const RECONCILIATION_RESOLUTION_MAX_LENGTH = 1000;
export const RECONCILIATION_IDEMPOTENCY_PATTERN =
  /^[A-Za-z0-9._:-]{8,128}$/;

export const RECONCILIATION_PROVIDERS = Object.freeze(['stripe', 'paynow']);

export const RECONCILIATION_PROVIDER_LABELS = Object.freeze({
  stripe: 'Stripe',
  paynow: 'Paynow',
});

export const SETTLEMENT_REPORT_STATUSES = Object.freeze([
  'imported',
  'processed',
  'failed',
]);

export const SETTLEMENT_REPORT_STATUS_LABELS = Object.freeze({
  imported: 'Imported',
  processed: 'Processed',
  failed: 'Failed',
});

export const SETTLEMENT_REPORT_STATUS_TONES = Object.freeze({
  imported: 'warning',
  processed: 'positive',
  failed: 'danger',
});

export const RECONCILIATION_RUN_STATUSES = Object.freeze([
  'running',
  'completed',
  'failed',
]);

export const RECONCILIATION_RUN_STATUS_LABELS = Object.freeze({
  running: 'Running',
  completed: 'Completed',
  failed: 'Failed',
});

export const RECONCILIATION_RUN_STATUS_TONES = Object.freeze({
  running: 'warning',
  completed: 'positive',
  failed: 'danger',
});

export const RECONCILIATION_EXCEPTION_STATUSES = Object.freeze([
  'open',
  'resolved',
]);

export const RECONCILIATION_EXCEPTION_STATUS_LABELS = Object.freeze({
  open: 'Open',
  resolved: 'Resolved',
});

export const RECONCILIATION_EXCEPTION_STATUS_TONES = Object.freeze({
  open: 'warning',
  resolved: 'positive',
});

export const RECONCILIATION_EXCEPTION_CODES = Object.freeze([
  'missing_local_record',
  'amount_mismatch',
  'currency_mismatch',
  'status_mismatch',
  'missing_ledger_entry',
  'unreported_local_record',
]);

export const RECONCILIATION_EXCEPTION_CODE_LABELS = Object.freeze({
  missing_local_record: 'Missing local record',
  amount_mismatch: 'Amount mismatch',
  currency_mismatch: 'Currency mismatch',
  status_mismatch: 'Status mismatch',
  missing_ledger_entry: 'Missing ledger entry',
  unreported_local_record: 'Unreported local record',
});

export const RECONCILIATION_EXCEPTION_CODE_DESCRIPTIONS = Object.freeze({
  missing_local_record:
    'The provider reported a transaction that has no matching local payment, refund or payout.',
  amount_mismatch: 'The provider amount differs from the local record amount.',
  currency_mismatch:
    'The provider currency differs from the local record currency.',
  status_mismatch: 'The provider status does not match the local record.',
  missing_ledger_entry:
    'A settled provider record has no matching ledger entry.',
  unreported_local_record:
    'A local record in the period is missing from the provider settlement report.',
});

export const RECONCILIATION_ENTRY_TYPES = Object.freeze([
  'payment',
  'refund',
  'payout',
]);

export const RECONCILIATION_ENTRY_TYPE_LABELS = Object.freeze({
  payment: 'Payment',
  refund: 'Refund',
  payout: 'Payout',
});

export const RECONCILIATION_ENTRY_STATUSES = Object.freeze([
  'settled',
  'pending',
  'reversed',
  'failed',
]);

export const RECONCILIATION_CURRENCIES = Object.freeze(['USD', 'ZiG']);

export const RECONCILIATION_CSV_REQUIRED_COLUMNS = Object.freeze([
  'providerTransactionId',
  'type',
  'amountMinor',
  'currency',
  'status',
  'occurredAt',
]);

export const RECONCILIATION_CSV_OPTIONAL_COLUMNS = Object.freeze([
  'feeMinor',
  'reference',
]);

export const RECONCILIATION_CSV_COLUMNS = Object.freeze([
  ...RECONCILIATION_CSV_REQUIRED_COLUMNS,
  ...RECONCILIATION_CSV_OPTIONAL_COLUMNS,
]);

export const RECONCILIATION_CSV_TEMPLATE = [
  'providerTransactionId,type,amountMinor,currency,status,occurredAt,feeMinor,reference',
  'ch_123,payment,12500,USD,settled,2026-01-15T12:00:00Z,375,booking-123',
].join('\n');

export const RECONCILIATION_JSON_EXAMPLE = Object.freeze({
  provider: 'stripe',
  periodStart: '2026-01-01T00:00:00.000Z',
  periodEnd: '2026-02-01T00:00:00.000Z',
  source: 'stripe-dashboard-export',
  entries: [
    {
      providerTransactionId: 'ch_123',
      type: 'payment',
      amountMinor: 12500,
      currency: 'USD',
      status: 'settled',
      occurredAt: '2026-01-15T12:00:00.000Z',
      feeMinor: 375,
      reference: 'booking-123',
    },
  ],
});

export const RECONCILIATION_CSV_TRUNCATED_NOTICE =
  'Only the first 100 row errors are shown. Fix these and upload the file again to see the rest.';

const RECONCILIATION_ERROR_MESSAGES = Object.freeze({
  SETTLEMENT_REPORT_DUPLICATE:
    'This settlement report has already been imported. Change the period or entries, or open the existing report.',
  SETTLEMENT_PERIOD_INVALID:
    'The period is invalid. Period start must be before period end.',
  RECONCILIATION_CSV_INVALID:
    'The CSV file has row errors. Fix the rows listed below and upload it again.',
  RECONCILIATION_CSV_FILE_REQUIRED: 'Choose a CSV file to upload.',
  RECONCILIATION_CSV_TOO_LARGE:
    'The CSV file is too large. Upload a file no larger than 2 MB.',
  SETTLEMENT_REPORT_NOT_FOUND:
    'That settlement report was not found. Reload the list and try again.',
  RECONCILIATION_RUN_NOT_FOUND:
    'That reconciliation run was not found. Reload the list and try again.',
  RECONCILIATION_EXCEPTION_NOT_FOUND:
    'That reconciliation exception was not found. Reload the list and try again.',
  IDEMPOTENCY_KEY_REUSED:
    'This Idempotency-Key was already used for a different request body. Submit again with a new key.',
  IDEMPOTENCY_IN_PROGRESS:
    'A request with this Idempotency-Key is still in progress. Wait a moment and retry with the same key.',
  IDEMPOTENCY_KEY_INVALID:
    'The Idempotency-Key must be 8–128 characters using letters, numbers, dot, underscore, colon or hyphen.',
  VALIDATION_ERROR: 'Check the highlighted fields and try again.',
  INVALID_EXPORT_FILTERS: 'Check the filters and try again.',
  UNSUPPORTED_MEDIA_TYPE:
    'Choose a CSV file (text/csv) no larger than 2 MB.',
  PERMISSION_DENIED:
    'You do not have permission to manage reconciliation.',
  FORBIDDEN: 'You do not have permission to manage reconciliation.',
});

const ISO_INPUT_PATTERN =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function requireObject(input) {
  return isPlainObject(input) ? input : {};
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

  if (typeof value !== 'string' || !value.trim()) return NaN;

  const number = Number(value.trim());

  return Number.isSafeInteger(number) ? number : NaN;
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

function hasValidCalendarDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseDateInput(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value !== 'string') return null;

  const text = value.trim();

  if (!text || !ISO_INPUT_PATTERN.test(text) || !hasValidCalendarDate(text)) {
    return null;
  }

  const date = new Date(text);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function isReconciliationObjectId(value) {
  return (
    typeof value === 'string' &&
    RECONCILIATION_OBJECT_ID_PATTERN.test(value)
  );
}

export function isValidIdempotencyKey(value) {
  return (
    typeof value === 'string' &&
    RECONCILIATION_IDEMPOTENCY_PATTERN.test(value)
  );
}

export function generateIdempotencyKey() {
  if (
    typeof globalThis === 'undefined' ||
    !globalThis.crypto ||
    typeof globalThis.crypto.randomUUID !== 'function'
  ) {
    throw new Error('crypto.randomUUID is not available');
  }

  return globalThis.crypto.randomUUID();
}

// A retry should reuse the same Idempotency-Key when the outcome is unknown
// (network failure or 5xx) or the first request is still in progress. A
// definitive 4xx means the key can be abandoned for the next attempt.
export function shouldRetainIdempotencyKey(error) {
  const status = Number(error?.status);

  if (!Number.isFinite(status) || status <= 0 || status >= 500) return true;

  return error?.errorCode === 'IDEMPOTENCY_IN_PROGRESS';
}

// Recursively maps Mongoose `_id` fields (including populated users, reports
// and related payment/refund/payout documents) to `id`, drops `__v`, and
// turns Date values into ISO strings. The API's toJSON plugin strips
// createdAt/updatedAt, so normalizers below treat timestamps as optional.
export function normalizeReconciliationIds(value) {
  if (Array.isArray(value)) return value.map(normalizeReconciliationIds);
  if (value instanceof Date) return value.toISOString();
  if (!value || typeof value !== 'object') return value;

  if (typeof value.toHexString === 'function') {
    return value.toHexString();
  }

  const result = {};

  for (const [key, child] of Object.entries(value)) {
    if (key === '__v') continue;

    if (key === '_id') {
      if (result.id === undefined) result.id = entityId(child) || child;
      continue;
    }

    result[key] = normalizeReconciliationIds(child);
  }

  return result;
}

export function normalizeReconciliationUser(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'string') {
    return { id: value, username: null, email: null };
  }
  if (!isPlainObject(value)) return null;

  const source = normalizeReconciliationIds(value);

  return {
    id: entityId(source) || null,
    username: textOrNull(source.username),
    email: textOrNull(source.email),
  };
}

export function reconciliationUserLabel(user) {
  if (!user) return '';

  const source = typeof user === 'string' ? { id: user } : user;
  const label = source.username || source.email || '';

  if (label) return label;

  return source.id
    ? `User ${String(source.id).slice(-8).toUpperCase()}`
    : '';
}

function normalizeRelatedRecord(value) {
  return isPlainObject(value) ? normalizeReconciliationIds(value) : null;
}

export function normalizeSettlementReport(raw) {
  const source = isPlainObject(raw)
    ? normalizeReconciliationIds(raw)
    : {};

  return {
    id: entityId(source),
    reportKey: typeof source.reportKey === 'string' ? source.reportKey : '',
    provider: typeof source.provider === 'string' ? source.provider : '',
    periodStart: dateText(source.periodStart),
    periodEnd: dateText(source.periodEnd),
    source: textOrNull(source.source),
    rowCount: finiteNumberOr(source.rowCount, 0),
    checksum: typeof source.checksum === 'string' ? source.checksum : '',
    fileSha256: textOrNull(source.fileSha256),
    status:
      typeof source.status === 'string' && source.status
        ? source.status
        : 'imported',
    importedBy: normalizeReconciliationUser(source.importedBy),
    importedAt: dateText(source.importedAt),
    metadata: isPlainObject(source.metadata) ? source.metadata : {},
    createdAt: dateText(source.createdAt),
    updatedAt: dateText(source.updatedAt),
  };
}

export function normalizeReconciliationRun(raw) {
  const source = isPlainObject(raw)
    ? normalizeReconciliationIds(raw)
    : {};

  return {
    id: entityId(source),
    report: isPlainObject(source.report)
      ? normalizeSettlementReport(source.report)
      : null,
    reportId: entityId(source.report) || null,
    provider: typeof source.provider === 'string' ? source.provider : '',
    periodStart: dateText(source.periodStart),
    periodEnd: dateText(source.periodEnd),
    status:
      typeof source.status === 'string' && source.status
        ? source.status
        : 'running',
    rowCount: finiteNumberOr(source.rowCount, 0),
    matchedCount: finiteNumberOr(source.matchedCount, 0),
    exceptionCount: finiteNumberOr(source.exceptionCount, 0),
    totals: Array.isArray(source.totals)
      ? source.totals.filter(isPlainObject).map((total) => ({
          currency:
            typeof total.currency === 'string' ? total.currency : null,
          providerMinor: finiteNumberOr(total.providerMinor, 0),
          localMinor: finiteNumberOr(total.localMinor, 0),
          differenceMinor: finiteNumberOr(total.differenceMinor, 0),
        }))
      : [],
    startedBy: normalizeReconciliationUser(source.startedBy),
    completedAt: dateText(source.completedAt),
    error: textOrNull(source.error),
    metadata: isPlainObject(source.metadata) ? source.metadata : {},
    createdAt: dateText(source.createdAt),
    updatedAt: dateText(source.updatedAt),
  };
}

export function normalizeReconciliationException(raw) {
  const source = isPlainObject(raw)
    ? normalizeReconciliationIds(raw)
    : {};

  return {
    id: entityId(source),
    run: isPlainObject(source.run)
      ? normalizeReconciliationRun(source.run)
      : null,
    runId: entityId(source.run) || null,
    reportId: entityId(source.report) || null,
    provider: typeof source.provider === 'string' ? source.provider : '',
    type: typeof source.type === 'string' ? source.type : '',
    code: typeof source.code === 'string' ? source.code : '',
    providerTransactionId: textOrNull(source.providerTransactionId),
    payment: normalizeRelatedRecord(source.payment),
    paymentId: entityId(source.payment) || null,
    refund: normalizeRelatedRecord(source.refund),
    refundId: entityId(source.refund) || null,
    payout: normalizeRelatedRecord(source.payout),
    payoutId: entityId(source.payout) || null,
    amountMinor: finiteNumberOr(source.amountMinor, 0),
    currency: textOrNull(source.currency),
    expectedAmountMinor: isBlank(source.expectedAmountMinor)
      ? null
      : finiteNumberOr(source.expectedAmountMinor, null),
    actualAmountMinor: isBlank(source.actualAmountMinor)
      ? null
      : finiteNumberOr(source.actualAmountMinor, null),
    description:
      typeof source.description === 'string' ? source.description : '',
    status:
      typeof source.status === 'string' && source.status
        ? source.status
        : 'open',
    resolution: textOrNull(source.resolution),
    resolvedBy: normalizeReconciliationUser(source.resolvedBy),
    resolvedAt: dateText(source.resolvedAt),
    metadata: isPlainObject(source.metadata) ? source.metadata : {},
    createdAt: dateText(source.createdAt),
    updatedAt: dateText(source.updatedAt),
  };
}

export function formatReconciliationDate(value) {
  return formatFinanceDateTime(value);
}

function providerField(raw, errors, value) {
  const provider = trimmedText(raw);

  if (!provider || !RECONCILIATION_PROVIDERS.includes(provider)) {
    errors.provider = 'Choose Stripe or Paynow';
    return;
  }

  value.provider = provider;
}

function periodFields(source, errors, value) {
  const start = parseDateInput(source.periodStart);
  const end = parseDateInput(source.periodEnd);

  if (!start) errors.periodStart = 'Enter a valid period start';
  else value.periodStart = start.toISOString();

  if (!end) errors.periodEnd = 'Enter a valid period end';
  else value.periodEnd = end.toISOString();

  if (start && end && start >= end) {
    errors.periodEnd = 'Period end must be after period start';
  }
}

function sourceField(source, errors, value) {
  const raw = source.source;

  if (raw === undefined || raw === null) return;

  if (typeof raw !== 'string') {
    errors.source = 'Enter a source of up to 254 characters';
    return;
  }

  const text = raw.trim();

  if (text.length > 254) {
    errors.source = 'Keep the source to 254 characters or fewer';
    return;
  }

  if (text) value.source = text;
}

function metadataField(raw, errors, value) {
  if (raw === undefined || raw === null) return;

  if (!isPlainObject(raw)) {
    errors.metadata = 'Metadata must be a JSON object';
    return;
  }

  value.metadata = raw;
}

function validateEntry(raw, index) {
  const entryErrors = [];
  const entry = {};
  const prefix = `Entry ${index + 1}`;

  const idValue = raw.providerTransactionId;
  const idText = typeof idValue === 'string' ? idValue.trim() : '';

  if (!idText) {
    entryErrors.push('providerTransactionId is required');
  } else if (idText.length > 200) {
    entryErrors.push('providerTransactionId must be at most 200 characters');
  } else {
    entry.providerTransactionId = idText;
  }

  if (!RECONCILIATION_ENTRY_TYPES.includes(raw.type)) {
    entryErrors.push('type must be payment, refund or payout');
  } else {
    entry.type = raw.type;
  }

  const amount = parseInteger(raw.amountMinor);

  if (!Number.isInteger(amount)) {
    entryErrors.push('amountMinor must be a whole number of minor units');
  } else if (amount < 1) {
    entryErrors.push('amountMinor must be at least 1 minor unit');
  } else {
    entry.amountMinor = amount;
  }

  if (!RECONCILIATION_CURRENCIES.includes(raw.currency)) {
    entryErrors.push('currency must be USD or ZiG');
  } else {
    entry.currency = raw.currency;
  }

  if (!RECONCILIATION_ENTRY_STATUSES.includes(raw.status)) {
    entryErrors.push('status must be settled, pending, reversed or failed');
  } else {
    entry.status = raw.status;
  }

  const occurredAt = parseDateInput(raw.occurredAt);

  if (!occurredAt) {
    entryErrors.push('occurredAt must be an ISO 8601 date');
  } else {
    entry.occurredAt = occurredAt.toISOString();
  }

  if (
    raw.feeMinor === undefined ||
    raw.feeMinor === null ||
    raw.feeMinor === ''
  ) {
    entry.feeMinor = 0;
  } else {
    const fee = parseInteger(raw.feeMinor);

    if (!Number.isInteger(fee) || fee < 0) {
      entryErrors.push('feeMinor must be a non-negative whole number');
    } else {
      entry.feeMinor = fee;
    }
  }

  if (
    raw.reference === undefined ||
    raw.reference === null ||
    raw.reference === ''
  ) {
    entry.reference = null;
  } else if (typeof raw.reference !== 'string') {
    entryErrors.push('reference must be text of at most 200 characters');
  } else {
    const reference = raw.reference.trim();

    if (reference.length > 200) {
      entryErrors.push('reference must be at most 200 characters');
    } else {
      entry.reference = reference || null;
    }
  }

  if (raw.metadata !== undefined && raw.metadata !== null) {
    if (!isPlainObject(raw.metadata)) {
      entryErrors.push('metadata must be a JSON object');
    } else {
      entry.metadata = raw.metadata;
    }
  }

  if (entryErrors.length) {
    return { error: `${prefix}: ${entryErrors[0]}` };
  }

  return { entry };
}

export function validateReconciliationImportInput(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};

  providerField(source.provider, errors, value);
  periodFields(source, errors, value);
  sourceField(source, errors, value);
  metadataField(source.metadata, errors, value);

  if (!Array.isArray(source.entries)) {
    errors.entries =
      source.entries === undefined ||
      source.entries === null ||
      source.entries === ''
        ? 'Add at least one settlement entry'
        : 'Entries must be a JSON array';
  } else if (source.entries.length === 0) {
    errors.entries = 'Add at least one settlement entry';
  } else if (source.entries.length > RECONCILIATION_CSV_MAX_ROWS) {
    errors.entries = `A settlement report can contain at most ${RECONCILIATION_CSV_MAX_ROWS} entries`;
  } else {
    const entries = [];
    const seen = new Set();

    for (let index = 0; index < source.entries.length; index += 1) {
      const rawEntry = source.entries[index];

      if (!isPlainObject(rawEntry)) {
        errors.entries = `Entry ${index + 1} must be a JSON object`;
        break;
      }

      const parsed = validateEntry(rawEntry, index);

      if (parsed.error) {
        errors.entries = parsed.error;
        break;
      }

      const key = `${parsed.entry.type}:${parsed.entry.providerTransactionId}`;

      if (seen.has(key)) {
        errors.entries = `Entry ${index + 1}: duplicate type and providerTransactionId ${parsed.entry.providerTransactionId}`;
        break;
      }

      seen.add(key);
      entries.push(parsed.entry);
    }

    if (!errors.entries) value.entries = entries;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateReconciliationCsvMetadata(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};

  providerField(source.provider, errors, value);
  periodFields(source, errors, value);
  sourceField(source, errors, value);

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateReconciliationRunInput(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};
  const reportId = trimmedText(source.reportId);

  if (!reportId) {
    errors.reportId = 'Enter a report id';
  } else if (!isReconciliationObjectId(reportId)) {
    errors.reportId = 'Enter a valid report id (24 hexadecimal characters)';
  } else {
    value.reportId = reportId;
  }

  const include = source.includeUnreportedLocal;

  if (include === undefined || include === null) {
    value.includeUnreportedLocal = true;
  } else if (typeof include !== 'boolean') {
    errors.includeUnreportedLocal =
      'Choose whether to include unreported local records';
  } else {
    value.includeUnreportedLocal = include;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateReconciliationResolveInput(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};
  const raw = source.resolution;
  const resolution = typeof raw === 'string' ? raw.trim() : '';

  if (!resolution) {
    errors.resolution = 'Enter a resolution note';
  } else if (resolution.length > RECONCILIATION_RESOLUTION_MAX_LENGTH) {
    errors.resolution = `Keep the resolution to ${RECONCILIATION_RESOLUTION_MAX_LENGTH} characters or fewer`;
  } else {
    value.resolution = resolution;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function parseReconciliationImportJson(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return {
      valid: false,
      errors: { json: 'Paste a JSON settlement report' },
      value: null,
    };
  }

  let parsed;

  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return {
      valid: false,
      errors: {
        json: 'That is not valid JSON. Check for missing quotes, commas or brackets.',
      },
      value: null,
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      valid: false,
      errors: {
        json: 'The JSON must be one object with provider, periodStart, periodEnd and entries.',
      },
      value: null,
    };
  }

  return validateReconciliationImportInput(parsed);
}

function paginationFields(source, errors, value) {
  const rawPage = firstQueryValue(source.page);
  const rawLimit = firstQueryValue(source.limit);
  const page = isBlank(rawPage) ? 1 : parseInteger(rawPage);
  const limit = isBlank(rawLimit)
    ? RECONCILIATION_PAGE_SIZE
    : parseInteger(rawLimit);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > RECONCILIATION_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${RECONCILIATION_MAX_PAGE_SIZE} items per page`;
  }

  if (!errors.page) value.page = page;
  if (!errors.limit) value.limit = limit;
}

function reportStatusField(source, errors, value) {
  const status = trimmedText(firstQueryValue(source.status));

  if (!status) return;

  if (SETTLEMENT_REPORT_STATUSES.includes(status)) value.status = status;
  else errors.status = 'Choose a valid report status';
}

function runStatusField(source, errors, value) {
  const status = trimmedText(firstQueryValue(source.status));

  if (!status) return;

  if (RECONCILIATION_RUN_STATUSES.includes(status)) value.status = status;
  else errors.status = 'Choose a valid reconciliation run status';
}

function exceptionStatusField(source, errors, value) {
  const status = trimmedText(firstQueryValue(source.status));

  if (!status) return;

  if (RECONCILIATION_EXCEPTION_STATUSES.includes(status)) {
    value.status = status;
  } else {
    errors.status = 'Choose a valid exception status';
  }
}

function exceptionCodeField(source, errors, value) {
  const code = trimmedText(firstQueryValue(source.code));

  if (!code) return;

  if (RECONCILIATION_EXCEPTION_CODES.includes(code)) value.code = code;
  else errors.code = 'Choose a valid exception code';
}

function listProviderField(source, errors, value) {
  const provider = trimmedText(firstQueryValue(source.provider));

  if (!provider) return;

  if (RECONCILIATION_PROVIDERS.includes(provider)) value.provider = provider;
  else errors.provider = 'Choose Stripe or Paynow';
}

function reportIdField(source, errors, value, key) {
  const report = trimmedText(firstQueryValue(source[key]));

  if (!report) return;

  if (isReconciliationObjectId(report)) value[key] = report;
  else errors[key] = `Enter a valid ${key} id (24 hexadecimal characters)`;
}

export function validateReconciliationReportListQuery(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};

  listProviderField(source, errors, value);
  reportStatusField(source, errors, value);
  paginationFields(source, errors, value);

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateReconciliationRunListQuery(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};

  listProviderField(source, errors, value);
  runStatusField(source, errors, value);
  reportIdField(source, errors, value, 'report');
  paginationFields(source, errors, value);

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateReconciliationExceptionListQuery(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};

  listProviderField(source, errors, value);
  exceptionStatusField(source, errors, value);
  exceptionCodeField(source, errors, value);
  reportIdField(source, errors, value, 'run');
  paginationFields(source, errors, value);

  return { valid: Object.keys(errors).length === 0, errors, value };
}

function appendListQuery(value, keys) {
  const params = new URLSearchParams();
  const page = Number(value.page) || 1;
  const limit = Number(value.limit) || RECONCILIATION_PAGE_SIZE;

  params.set('page', String(page));
  params.set('limit', String(limit));

  for (const key of keys) {
    if (value[key]) params.set(key, String(value[key]));
  }

  return params.toString();
}

export function buildReconciliationReportListQuery(value = {}) {
  return appendListQuery(value, ['provider', 'status']);
}

export function buildReconciliationRunListQuery(value = {}) {
  return appendListQuery(value, ['provider', 'status', 'report']);
}

export function buildReconciliationExceptionListQuery(value = {}) {
  return appendListQuery(value, ['provider', 'status', 'code', 'run']);
}

export function normalizeCsvErrorDetails(details) {
  const source = isPlainObject(details) ? details : {};
  const rawErrors = Array.isArray(details)
    ? details
    : Array.isArray(source.errors)
      ? source.errors
      : [];
  const errors = [];

  for (const raw of rawErrors) {
    if (!isPlainObject(raw)) continue;

    const message =
      typeof raw.message === 'string' ? raw.message.trim() : '';
    const code =
      typeof raw.code === 'string' && raw.code.trim() ? raw.code.trim() : null;

    if (!message && !code) continue;

    const numericRow = Number(raw.row);

    errors.push({
      row:
        Number.isInteger(numericRow) && numericRow > 0 ? numericRow : null,
      column:
        typeof raw.column === 'string' && raw.column.trim()
          ? raw.column.trim()
          : null,
      code,
      message: message || code,
    });
  }

  return { errors, truncated: Boolean(source.truncated) };
}

export function describeCsvRowError(error) {
  const message =
    (typeof error?.message === 'string' && error.message.trim()) ||
    (typeof error?.code === 'string' && error.code.trim()) ||
    'CSV row is invalid';
  const parts = [];

  if (error?.row) parts.push(`Row ${Number(error.row)}`);
  if (error?.column) parts.push(`column ${String(error.column)}`);

  return parts.length ? `${parts.join(', ')}: ${message}` : message;
}

export function reconciliationErrorMessage(errorCode, fallback) {
  return (
    RECONCILIATION_ERROR_MESSAGES[errorCode] ||
    fallback ||
    'We could not complete that reconciliation request. Please try again.'
  );
}

export function reconciliationProviderLabel(provider) {
  return (
    RECONCILIATION_PROVIDER_LABELS[provider] ||
    (typeof provider === 'string' && provider ? provider : 'Provider')
  );
}

export function reportStatusLabel(status) {
  return (
    SETTLEMENT_REPORT_STATUS_LABELS[status] ||
    (typeof status === 'string' && status ? status : 'Report')
  );
}

export function reportStatusTone(status) {
  return SETTLEMENT_REPORT_STATUS_TONES[status] || 'neutral';
}

export function runStatusLabel(status) {
  return (
    RECONCILIATION_RUN_STATUS_LABELS[status] ||
    (typeof status === 'string' && status ? status : 'Run')
  );
}

export function runStatusTone(status) {
  return RECONCILIATION_RUN_STATUS_TONES[status] || 'neutral';
}

export function exceptionStatusLabel(status) {
  return (
    RECONCILIATION_EXCEPTION_STATUS_LABELS[status] ||
    (typeof status === 'string' && status ? status : 'Exception')
  );
}

export function exceptionStatusTone(status) {
  return RECONCILIATION_EXCEPTION_STATUS_TONES[status] || 'neutral';
}

export function exceptionCodeLabel(code) {
  return (
    RECONCILIATION_EXCEPTION_CODE_LABELS[code] ||
    (typeof code === 'string' && code ? code : 'Exception')
  );
}

export function exceptionCodeDescription(code) {
  return RECONCILIATION_EXCEPTION_CODE_DESCRIPTIONS[code] || '';
}

export function entryTypeLabel(type) {
  return (
    RECONCILIATION_ENTRY_TYPE_LABELS[type] ||
    (typeof type === 'string' && type ? type : 'Entry')
  );
}
