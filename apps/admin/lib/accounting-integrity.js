// Validation and presentation helpers for the financial-integrity report.
//
// The API recomputes every check from the ledgers and collections on each
// request. The admin app only validates the filters and presents the report;
// it never combines or recalculates the figures client-side.

export const INTEGRITY_REPORT_LIMIT = 50;
export const INTEGRITY_MAX_LIMIT = 100;

export const INTEGRITY_CURRENCIES = Object.freeze([
  { value: '', label: 'All currencies' },
  { value: 'USD', label: 'USD' },
  { value: 'ZiG', label: 'ZiG' },
]);

export const INTEGRITY_CHECK_LABELS = Object.freeze({
  paymentTotals: 'Payment totals',
  bookingTotals: 'Booking totals',
  giftCardIntegrity: 'Gift cards',
  invoiceIntegrity: 'Invoices and credit notes',
  ledgerKeys: 'Ledger keys and fees',
  payoutAvailability: 'Payout availability',
});

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function integrityCheckLabel(key) {
  return INTEGRITY_CHECK_LABELS[key] || key || 'Integrity check';
}

export function validateIntegrityQuery(input = {}) {
  const errors = {};
  const value = {};
  const currency = normalizeText(firstQueryValue(input.currency)).toUpperCase();
  const rawLimit = firstQueryValue(input.limit);
  const limit =
    rawLimit === undefined || rawLimit === null || rawLimit === ''
      ? INTEGRITY_REPORT_LIMIT
      : Number(rawLimit);

  if (currency) {
    if (currency === 'USD' || currency === 'ZiG') value.currency = currency;
    else errors.currency = 'Choose USD or ZiG';
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > INTEGRITY_MAX_LIMIT
  ) {
    errors.limit = `Choose between 1 and ${INTEGRITY_MAX_LIMIT} issue samples`;
  } else {
    value.limit = limit;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function buildIntegrityQuery(input = {}) {
  const params = new URLSearchParams();
  if (input.currency) params.set('currency', input.currency);
  if (input.limit) params.set('limit', String(input.limit));
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function formatIntegrityIssueValue(value) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}
