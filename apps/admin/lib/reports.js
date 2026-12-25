// Reporting and saved-report-view helpers shared by the admin BFF and browser
// UI.
//
// The API remains the authority for report definitions, parameter validation
// and saved view ownership. These helpers mirror the report registry closely
// enough to give operators immediate feedback, build clean query strings and
// render the API's report payloads consistently.

export const RELATIVE_RANGES = Object.freeze([
  '7d',
  '30d',
  '90d',
  '180d',
  '365d',
]);

export const DEFAULT_TIMEZONE = 'Africa/Harare';
export const REPORT_CURRENCIES = Object.freeze(['USD', 'ZiG']);
export const REPORT_GRANULARITIES = Object.freeze(['day', 'week', 'month']);
export const MAX_REPORT_RANGE_DAYS = 3660;
export const REPORT_VIEW_NAME_MAX = 100;
export const MAX_REPORT_VIEWS = 50;

export const REPORT_KEYS = Object.freeze([
  'analytics.revenue',
  'analytics.top-tours',
  'analytics.top-destinations',
  'analytics.conversion',
  'analytics.cancellations',
  'analytics.guide-earnings',
  'ledger.summary',
]);

export const REPORT_KEY_LABELS = Object.freeze({
  'analytics.revenue': 'Revenue over time',
  'analytics.top-tours': 'Top tours',
  'analytics.top-destinations': 'Top destinations',
  'analytics.conversion': 'Booking conversion',
  'analytics.cancellations': 'Cancellations and refunds',
  'analytics.guide-earnings': 'Guide earnings',
  'ledger.summary': 'Ledger movement summary',
});

export const REPORT_KEY_DESCRIPTIONS = Object.freeze({
  'analytics.revenue':
    'Operating cash movements over time, preserving the legacy revenue definition.',
  'analytics.top-tours': 'Tours ranked by net collected revenue.',
  'analytics.top-destinations':
    'Destinations ranked by net collected revenue.',
  'analytics.conversion': 'Booking-stage counts and conversion rates.',
  'analytics.cancellations':
    'Cancellation and refund rates grouped by currency.',
  'analytics.guide-earnings':
    'Paid operator earnings by recipient and currency.',
  'ledger.summary':
    'Operating cash, promotional discounts, and gift-card movements by period and currency.',
});

// Capabilities mirror the API report registry. `limit` carries the accepted
// bounds for reports that take a top-N limit, otherwise `null`.
export const REPORT_CAPABILITIES = Object.freeze({
  'analytics.revenue': Object.freeze({
    currency: true,
    granularity: true,
    limit: null,
  }),
  'analytics.top-tours': Object.freeze({
    currency: true,
    granularity: false,
    limit: Object.freeze({ min: 1, max: 50, default: 10 }),
  }),
  'analytics.top-destinations': Object.freeze({
    currency: true,
    granularity: false,
    limit: Object.freeze({ min: 1, max: 50, default: 10 }),
  }),
  'analytics.conversion': Object.freeze({
    currency: false,
    granularity: false,
    limit: null,
  }),
  'analytics.cancellations': Object.freeze({
    currency: true,
    granularity: false,
    limit: null,
  }),
  'analytics.guide-earnings': Object.freeze({
    currency: true,
    granularity: false,
    limit: Object.freeze({ min: 1, max: 500, default: 100 }),
  }),
  'ledger.summary': Object.freeze({
    currency: true,
    granularity: true,
    limit: null,
  }),
});

export const RELATIVE_RANGE_LABELS = Object.freeze({
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  '180d': 'Last 180 days',
  '365d': 'Last 365 days',
});

export const GRANULARITY_LABELS = Object.freeze({
  day: 'Daily',
  week: 'Weekly',
  month: 'Monthly',
});

export const GRANULARITY_DEFAULT_LABELS = Object.freeze({
  day: 'daily',
  week: 'weekly',
  month: 'monthly',
});

export const CURRENCY_FILTER_LABELS = Object.freeze({
  '': 'All currencies',
  USD: 'USD',
  ZiG: 'ZiG',
});

export const REVENUE_METRIC_LABELS = Object.freeze({
  grossMinor: 'Gross charges',
  refundsMinor: 'Refunds',
  adjustmentsInMinor: 'Adjustments in',
  adjustmentsOutMinor: 'Adjustments out',
  payoutsMinor: 'Payouts',
  revenueMinor: 'Revenue',
  netCashMinor: 'Net cash',
});

export const LEDGER_CASH_LABELS = Object.freeze({
  chargesMinor: 'Charges',
  refundsMinor: 'Refunds',
  payoutsMinor: 'Payouts',
  adjustmentsInMinor: 'Adjustments in',
  adjustmentsOutMinor: 'Adjustments out',
  providerFeesMinor: 'Provider fees',
  netOperatingCashMinor: 'Net operating cash',
});

export const LEDGER_PROMOTION_LABELS = Object.freeze({
  discountMinor: 'Promotional discounts',
  count: 'Redemptions',
});

export const LEDGER_GIFT_CARD_LABELS = Object.freeze({
  purchasesMinor: 'Purchases',
  issuedMinor: 'Issued',
  redeemedMinor: 'Redeemed',
  voidedMinor: 'Voided',
  reversedMinor: 'Reversed',
  restoredMinor: 'Restored',
  cashReversalsMinor: 'Cash reversals',
  netLiabilityMovementMinor: 'Net liability movement',
});

export const CONVERSION_COUNT_LABELS = Object.freeze({
  created: 'Created',
  paid: 'Paid',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
});

export const CONVERSION_RATE_LABELS = Object.freeze({
  createdToPaid: 'Created → paid',
  createdToConfirmed: 'Created → confirmed',
  createdToCompleted: 'Created → completed',
  paidToConfirmed: 'Paid → confirmed',
  paidToCompleted: 'Paid → completed',
  cancellation: 'Cancellation rate',
});

export const CANCELLATION_LABELS = Object.freeze({
  totalBookings: 'Total bookings',
  cancelledBookings: 'Cancelled',
  completedBookings: 'Completed',
  noShowBookings: 'No-show',
  cancellationRate: 'Cancellation rate',
});

export const REFUND_LABELS = Object.freeze({
  count: 'Refunds',
  amountMinor: 'Refunded amount',
  grossChargesMinor: 'Gross charges',
  refundRate: 'Refund rate',
});

export const REPORT_ERROR_MESSAGES = Object.freeze({
  REPORT_VIEW_STALE:
    'This saved view was built with an older report definition. Update it with the current parameters before running it.',
  REPORT_VIEW_NAME_TAKEN:
    'You already have a saved view with that name for this report. Choose another name.',
  REPORT_VIEW_DEFAULT_CONFLICT:
    'Another view became the default for this report. Refresh the list and try again.',
  REPORT_VIEW_LIMIT:
    'You have reached the limit of 50 saved report views. Delete one before saving another.',
  REPORT_NOT_FOUND: 'That report is not available any more.',
  REPORT_VIEW_NOT_FOUND:
    'That saved view could not be found. It may have been deleted.',
  INVALID_REPORT_PARAMETERS:
    'Some report parameters are not valid. Check the date range, time zone and filters, then try again.',
  PERMISSION_DENIED:
    'Your role does not have permission to view this report.',
});

const REPORT_KEY_PATTERN = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/i;

const QUERY_PARAMETER_ORDER = Object.freeze([
  'relativeRange',
  'from',
  'to',
  'timezone',
  'currency',
  'granularity',
  'limit',
]);

const EMPTY_CAPABILITIES = Object.freeze({
  currency: false,
  granularity: false,
  limit: null,
});

function firstValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function textValue(value) {
  const raw = firstValue(value);

  if (raw === undefined || raw === null) return '';
  return String(raw).trim();
}

function hasText(value) {
  return textValue(value) !== '';
}

export function isReportKey(value) {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 100 &&
    REPORT_KEY_PATTERN.test(value)
  );
}

export function isAdminObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

export function isReportViewId(value) {
  return isAdminObjectId(value);
}

export function reportCapabilities(reportKey) {
  return REPORT_CAPABILITIES[reportKey] || EMPTY_CAPABILITIES;
}

export function supportsCurrency(reportKey) {
  return Boolean(REPORT_CAPABILITIES[reportKey]?.currency);
}

export function supportsGranularity(reportKey) {
  return Boolean(REPORT_CAPABILITIES[reportKey]?.granularity);
}

export function reportLimitBounds(reportKey) {
  return REPORT_CAPABILITIES[reportKey]?.limit || null;
}

export function reportLabel(key, fallback = '') {
  if (key && REPORT_KEY_LABELS[key]) return REPORT_KEY_LABELS[key];
  if (fallback) return fallback;
  return key || 'Report';
}

export function reportErrorMessage(errorCode, fallback = '') {
  if (errorCode && REPORT_ERROR_MESSAGES[errorCode]) {
    return REPORT_ERROR_MESSAGES[errorCode];
  }

  return (
    fallback ||
    'We could not complete that report request. Please try again.'
  );
}

export function formatReportNumber(value) {
  if (value === null || value === undefined || value === '') return '—';

  const numeric = Number(value);

  if (!Number.isFinite(numeric)) return '—';
  return new Intl.NumberFormat('en-US').format(numeric);
}

export function formatRatePercent(value) {
  if (value === null || value === undefined || value === '') return '—';

  const numeric = Number(value);

  if (!Number.isFinite(numeric)) return '—';

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'percent',
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch (error) {
    return `${Math.round(numeric * 10000) / 100}%`;
  }
}

export function formatReportDate(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch (error) {
    return date.toISOString().slice(0, 10);
  }
}

export function formatReportDateTime(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

function dateOnly(value) {
  const text = textValue(value);

  if (!text) return '';

  if (DATE_ONLY_PATTERN.test(text)) return text;

  const parsed = Date.parse(text);

  if (Number.isNaN(parsed)) return text;
  return new Date(parsed).toISOString().slice(0, 10);
}

function dateOnlyLabel(value) {
  const text = dateOnly(value);

  if (!text) return '';

  return formatReportDate(text) || text;
}

export function validateReportParameters(input = {}, options = {}) {
  const reportKey =
    typeof options === 'string' ? options : options?.reportKey || '';
  const capabilities = reportKey
    ? REPORT_CAPABILITIES[reportKey] || null
    : null;
  const errors = {};
  const value = {};
  const rawRelativeRange = textValue(input?.relativeRange);
  const rawFrom = textValue(input?.from);
  const rawTo = textValue(input?.to);
  const rawTimezone = textValue(input?.timezone);
  const rawCurrency = textValue(input?.currency);
  const rawGranularity = textValue(input?.granularity);
  const rawLimit = textValue(input?.limit);

  if (rawRelativeRange) {
    if (!RELATIVE_RANGES.includes(rawRelativeRange)) {
      errors.relativeRange = 'Choose one of the available relative ranges.';
    } else {
      value.relativeRange = rawRelativeRange;
    }
  }

  if (rawFrom) {
    if (!isReportDate(rawFrom)) {
      errors.from = 'Enter a valid date in YYYY-MM-DD format.';
    } else {
      value.from = rawFrom;
    }
  }

  if (rawTo) {
    if (!isReportDate(rawTo)) {
      errors.to = 'Enter a valid date in YYYY-MM-DD format.';
    } else {
      value.to = rawTo;
    }
  }

  if (rawRelativeRange && (rawFrom || rawTo)) {
    errors.relativeRange =
      'Choose either a relative range or an absolute date range, not both.';
  }

  if (!errors.from && !errors.to && value.from && value.to) {
    const fromMs = parseReportDate(value.from);
    const toMs = parseReportDate(value.to);

    if (fromMs !== null && toMs !== null) {
      if (fromMs >= toMs) {
        errors.to = 'The end date must be after the start date.';
      } else if (toMs - fromMs > MAX_REPORT_RANGE_DAYS * 86400000) {
        errors.to = `Report date ranges are limited to ${MAX_REPORT_RANGE_DAYS} days.`;
      }
    }
  }

  if (rawTimezone) {
    if (!isValidReportTimezone(rawTimezone)) {
      errors.timezone =
        'Enter a valid IANA time zone, for example Africa/Harare.';
    } else {
      value.timezone = rawTimezone;
    }
  }

  if (rawCurrency) {
    if (capabilities && !capabilities.currency) {
      errors.currency = 'This report does not support a currency filter.';
    } else if (!REPORT_CURRENCIES.includes(rawCurrency)) {
      errors.currency = 'Choose USD, ZiG or all currencies.';
    } else {
      value.currency = rawCurrency;
    }
  }

  if (rawGranularity) {
    if (capabilities && !capabilities.granularity) {
      errors.granularity = 'This report does not support a granularity option.';
    } else if (!REPORT_GRANULARITIES.includes(rawGranularity)) {
      errors.granularity = 'Choose day, week or month.';
    } else {
      value.granularity = rawGranularity;
    }
  }

  if (rawLimit) {
    if (capabilities && !capabilities.limit) {
      errors.limit = 'This report does not support a result limit.';
    } else {
      const bounds = capabilities?.limit || { min: 1, max: 500 };
      const numeric = Number(rawLimit);

      if (
        !Number.isInteger(numeric) ||
        numeric < bounds.min ||
        numeric > bounds.max
      ) {
        errors.limit = `Enter a whole number between ${bounds.min} and ${bounds.max}.`;
      } else {
        value.limit = numeric;
      }
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function parseReportDate(value) {
  const text = textValue(value);

  if (!text) return null;

  if (DATE_ONLY_PATTERN.test(text)) {
    const [year, month, day] = text.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null;
    }

    return date.getTime();
  }

  if (!ISO_DATE_TIME_PATTERN.test(text)) return null;

  const parsed = Date.parse(text);
  return Number.isNaN(parsed) ? null : parsed;
}

export function isReportDate(value) {
  return parseReportDate(value) !== null;
}

export function isValidReportTimezone(value) {
  const timezone = textValue(value);

  if (!timezone) return false;

  if (
    typeof Intl === 'undefined' ||
    typeof Intl.DateTimeFormat !== 'function'
  ) {
    return true;
  }

  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format();
    return true;
  } catch (error) {
    return false;
  }
}

export function buildReportQueryString(parameters = {}) {
  const params = new URLSearchParams();
  const source =
    parameters && typeof parameters === 'object' ? parameters : {};

  for (const key of QUERY_PARAMETER_ORDER) {
    const raw = firstValue(source[key]);

    if (raw === undefined || raw === null) continue;

    const text = String(raw).trim();
    if (text) params.set(key, text);
  }

  return params.toString();
}

export function buildReportViewListQuery(reportKey) {
  const key = textValue(reportKey);
  return key ? `reportKey=${encodeURIComponent(key)}` : '';
}

export function normalizeReportViewName(value) {
  return textValue(value).replace(/\s+/g, ' ').trim();
}

export function validateReportViewName(value) {
  const name = normalizeReportViewName(value);

  if (!name) {
    return {
      valid: false,
      value: '',
      error: 'Give this saved view a name.',
      errors: { name: 'Give this saved view a name.' },
    };
  }

  if (name.length > REPORT_VIEW_NAME_MAX) {
    const error = `View names must be ${REPORT_VIEW_NAME_MAX} characters or fewer.`;
    return { valid: false, value: name, error, errors: { name: error } };
  }

  return { valid: true, value: name, errors: {} };
}

export function validateReportViewCreateInput(input = {}) {
  const source =
    input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const errors = {};
  const value = {};
  const reportKey = textValue(source.reportKey);

  if (!reportKey) {
    errors.reportKey = 'Choose a report to save a view for.';
  } else if (!isReportKey(reportKey) || !REPORT_CAPABILITIES[reportKey]) {
    errors.reportKey = 'Choose a report from the catalogue.';
  } else {
    value.reportKey = reportKey;
  }

  const name = validateReportViewName(source.name);

  if (!name.valid) {
    errors.name = name.error;
  } else {
    value.name = name.value;
  }

  if (
    source.isDefault !== undefined &&
    typeof source.isDefault !== 'boolean'
  ) {
    errors.isDefault = 'Choose whether this view is the default.';
  } else {
    value.isDefault = source.isDefault === true;
  }

  const parameters = validateReportParameters(source.parameters ?? {}, {
    reportKey: value.reportKey,
  });

  if (!parameters.valid) {
    errors.parameters =
      Object.values(parameters.errors)[0] ||
      'Check the report parameters and try again.';
  }

  value.parameters = parameters.value;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
    parameterErrors: parameters.errors,
  };
}

export function validateReportViewUpdateInput(input = {}, options = {}) {
  const reportKey =
    typeof options === 'string' ? options : options?.reportKey || '';
  const source =
    input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const errors = {};
  const value = {};
  let fields = 0;

  if (source.name !== undefined) {
    fields += 1;
    const name = validateReportViewName(source.name);

    if (!name.valid) {
      errors.name = name.error;
    } else {
      value.name = name.value;
    }
  }

  if (source.parameters !== undefined) {
    fields += 1;
    const parameters = validateReportParameters(source.parameters ?? {}, {
      reportKey,
    });

    if (!parameters.valid) {
      errors.parameters =
        Object.values(parameters.errors)[0] ||
        'Check the report parameters and try again.';
    } else {
      value.parameters = parameters.value;
    }
  }

  if (source.isDefault !== undefined) {
    fields += 1;

    if (typeof source.isDefault !== 'boolean') {
      errors.isDefault = 'Choose whether this view is the default.';
    } else {
      value.isDefault = source.isDefault;
    }
  }

  if (fields === 0) {
    errors.form = 'Choose at least one field to update.';
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function defaultReportControls(report = {}) {
  const capabilities = reportCapabilities(report?.key);
  const defaults =
    report?.defaults && typeof report.defaults === 'object'
      ? report.defaults
      : {};
  const relativeRange = RELATIVE_RANGES.includes(defaults.relativeRange)
    ? defaults.relativeRange
    : '30d';
  const timezone =
    textValue(defaults.timezone) ||
    textValue(report?.timezone) ||
    DEFAULT_TIMEZONE;
  const granularity = capabilities.granularity
    ? REPORT_GRANULARITIES.includes(defaults.granularity)
      ? defaults.granularity
      : 'day'
    : '';
  let limit = '';

  if (capabilities.limit) {
    const candidate = Number(defaults.limit);
    limit = String(
      Number.isInteger(candidate) &&
        candidate >= capabilities.limit.min &&
        candidate <= capabilities.limit.max
        ? candidate
        : capabilities.limit.default
    );
  }

  return {
    mode: 'relative',
    relativeRange,
    from: '',
    to: '',
    timezone,
    currency: '',
    granularity,
    limit,
  };
}

export function reportParametersFromControls(controls = {}, reportKey) {
  const capabilities = reportCapabilities(reportKey);
  const candidate = {};
  const mode = controls?.mode === 'absolute' ? 'absolute' : 'relative';

  if (mode === 'absolute') {
    if (textValue(controls?.from)) candidate.from = textValue(controls.from);
    if (textValue(controls?.to)) candidate.to = textValue(controls.to);
  } else if (textValue(controls?.relativeRange)) {
    candidate.relativeRange = textValue(controls.relativeRange);
  }

  if (textValue(controls?.timezone)) {
    candidate.timezone = textValue(controls.timezone);
  }

  if (capabilities.currency && textValue(controls?.currency)) {
    candidate.currency = textValue(controls.currency);
  }

  if (capabilities.granularity && textValue(controls?.granularity)) {
    candidate.granularity = textValue(controls.granularity);
  }

  if (
    capabilities.limit &&
    controls?.limit !== undefined &&
    controls?.limit !== null &&
    textValue(controls.limit)
  ) {
    candidate.limit = textValue(controls.limit);
  }

  return candidate;
}

export function describeReportDefaults(report = {}) {
  const defaults =
    report?.defaults && typeof report.defaults === 'object'
      ? report.defaults
      : {};
  const parts = [];

  if (defaults.relativeRange) parts.push(String(defaults.relativeRange));
  if (defaults.timezone) parts.push(String(defaults.timezone));
  if (defaults.granularity) {
    parts.push(
      GRANULARITY_DEFAULT_LABELS[defaults.granularity] ||
        String(defaults.granularity)
    );
  }
  if (defaults.limit !== undefined && defaults.limit !== null) {
    parts.push(`limit ${defaults.limit}`);
  }
  if (defaults.currency) parts.push(String(defaults.currency));

  return parts.join(' · ');
}

export function summarizeReportParameters(parameters = {}) {
  const source =
    parameters && typeof parameters === 'object' ? parameters : {};
  const parts = [];

  if (source.relativeRange) {
    parts.push(
      RELATIVE_RANGE_LABELS[source.relativeRange] ||
        String(source.relativeRange)
    );
  } else if (source.from || source.to) {
    const from = dateOnlyLabel(source.from) || 'Start';
    const to = dateOnlyLabel(source.to) || 'now';
    parts.push(`${from} – ${to}`);
  }

  if (source.timezone) parts.push(String(source.timezone));

  if (source.granularity) {
    parts.push(
      GRANULARITY_LABELS[source.granularity] || String(source.granularity)
    );
  }

  if (source.currency) parts.push(String(source.currency));

  if (
    source.limit !== undefined &&
    source.limit !== null &&
    source.limit !== ''
  ) {
    parts.push(`Limit ${source.limit}`);
  }

  return parts.length
    ? parts.join(' · ')
    : 'Server default parameters';
}

export function normalizeReportCatalogue(reports) {
  if (!Array.isArray(reports)) return [];

  const seen = new Set();
  const normalized = [];

  for (const report of reports) {
    if (
      !report ||
      typeof report !== 'object' ||
      typeof report.key !== 'string' ||
      !isReportKey(report.key) ||
      seen.has(report.key)
    ) {
      continue;
    }

    seen.add(report.key);
    normalized.push({
      ...report,
      key: report.key,
      label:
        (typeof report.label === 'string' && report.label.trim()) ||
        reportLabel(report.key),
      description:
        typeof report.description === 'string' ? report.description : '',
      version: Number.isFinite(Number(report.version))
        ? Number(report.version)
        : 1,
      timezone:
        typeof report.timezone === 'string' && report.timezone
          ? report.timezone
          : DEFAULT_TIMEZONE,
      defaults:
        report.defaults && typeof report.defaults === 'object'
          ? report.defaults
          : {},
    });
  }

  return normalized;
}
