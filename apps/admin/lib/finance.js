// Finance administration helpers shared by the admin BFF and browser UI.
//
// The API owns payment/refund/payout state transitions, provider settlement
// and ledger entries. These helpers mirror its query/form rules, validate
// operator input and present finance state consistently.

export const FINANCE_PAGE_SIZE = 10;
export const FINANCE_MAX_PAGE_SIZE = 100;

export const FINANCE_CURRENCIES = Object.freeze(['USD', 'ZiG']);

export const PAYMENT_STATUSES = Object.freeze([
  'requires_payment',
  'requires_action',
  'processing',
  'requires_capture',
  'requires_reconciliation',
  'succeeded',
  'failed',
  'cancelled',
  'partially_refunded',
  'refunded',
]);

export const PAYMENT_STATUS_LABELS = Object.freeze({
  requires_payment: 'Requires payment',
  requires_action: 'Requires action',
  processing: 'Processing',
  requires_capture: 'Requires capture',
  requires_reconciliation: 'Needs reconciliation',
  succeeded: 'Succeeded',
  failed: 'Failed',
  cancelled: 'Cancelled',
  partially_refunded: 'Partially refunded',
  refunded: 'Refunded',
});

export const PAYMENT_PROVIDERS = Object.freeze(['stripe', 'paynow']);

export const PAYMENT_PROVIDER_LABELS = Object.freeze({
  stripe: 'Stripe',
  paynow: 'Paynow',
});

export const PAYMENT_METHOD_LABELS = Object.freeze({
  card: 'Card',
  other: 'Other',
  paynow: 'Paynow checkout',
  ecocash: 'EcoCash',
  onemoney: 'OneMoney',
  innbucks: 'InnBucks',
});

export const PAYMENT_PURPOSES = Object.freeze(['full', 'deposit', 'balance']);

export const PAYMENT_PURPOSE_LABELS = Object.freeze({
  full: 'Full payment',
  deposit: 'Deposit',
  balance: 'Remaining balance',
});

export const PAYOUT_STATUSES = Object.freeze([
  'pending',
  'processing',
  'paid',
  'partially_reversed',
  'failed',
]);

export const PAYOUT_STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  processing: 'Processing',
  paid: 'Paid',
  partially_reversed: 'Partially reversed',
  failed: 'Failed',
});

export const PAYOUT_PROVIDERS = Object.freeze([
  'stripe_connect',
  'paynow',
  'manual',
]);

export const PAYOUT_PROVIDER_LABELS = Object.freeze({
  stripe_connect: 'Stripe Connect',
  paynow: 'Paynow',
  manual: 'Manual',
});

export const REFUND_STATUSES = Object.freeze([
  'pending',
  'requires_reconciliation',
  'succeeded',
  'failed',
]);

export const REFUND_STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  requires_reconciliation: 'Needs reconciliation',
  succeeded: 'Succeeded',
  failed: 'Failed',
});

export const REFUND_TRIGGERS = Object.freeze([
  'operator',
  'cancellation',
  'late_payment',
  'chargeback',
]);

export const REFUND_TRIGGER_LABELS = Object.freeze({
  operator: 'Operator',
  cancellation: 'Cancellation',
  late_payment: 'Late payment',
  chargeback: 'Chargeback',
});

export const LEDGER_TYPES = Object.freeze([
  'charge',
  'refund',
  'payout',
  'adjustment',
  'provider_fee',
  'promo_discount',
  'gift_card_issue',
  'gift_card_purchase',
  'gift_card_reversal',
  'gift_card_redeem',
  'gift_card_refund',
  'gift_card_void',
]);

export const LEDGER_TYPE_LABELS = Object.freeze({
  charge: 'Charge',
  refund: 'Refund',
  payout: 'Payout',
  adjustment: 'Adjustment',
  provider_fee: 'Provider fee',
  promo_discount: 'Promotion discount',
  gift_card_issue: 'Gift card issued',
  gift_card_purchase: 'Gift card purchase',
  gift_card_reversal: 'Gift card reversal',
  gift_card_redeem: 'Gift card redeemed',
  gift_card_refund: 'Gift card refund',
  gift_card_void: 'Gift card voided',
});

export const LEDGER_ACCOUNTS = Object.freeze([
  'platform_cash',
  'operator_payable',
  'customer_refund',
  'operator_payout',
  'gift_card_liability',
  'promo_discount',
]);

export const LEDGER_ACCOUNT_LABELS = Object.freeze({
  platform_cash: 'Platform cash',
  operator_payable: 'Operator payable',
  customer_refund: 'Customer refund',
  operator_payout: 'Operator payout',
  gift_card_liability: 'Gift card liability',
  promo_discount: 'Promotion discount',
});

export const LEDGER_DIRECTIONS = Object.freeze(['in', 'out']);

export const LEDGER_DIRECTION_LABELS = Object.freeze({
  in: 'In',
  out: 'Out',
});

export const PAYOUT_ACCOUNT_STATUSES = Object.freeze([
  'pending',
  'onboarding',
  'active',
  'restricted',
  'disabled',
]);

export const PAYOUT_ACCOUNT_STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  onboarding: 'Onboarding',
  active: 'Active',
  restricted: 'Restricted',
  disabled: 'Disabled',
});

export const PAYMENT_SORT_OPTIONS = Object.freeze([
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'amountMinor:desc', label: 'Amount high to low' },
  { value: 'amountMinor:asc', label: 'Amount low to high' },
  { value: 'paidAt:desc', label: 'Recently paid' },
]);

export const PAYOUT_SORT_OPTIONS = Object.freeze([
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'amountMinor:desc', label: 'Amount high to low' },
  { value: 'amountMinor:asc', label: 'Amount low to high' },
  { value: 'processedAt:desc', label: 'Recently processed' },
]);

export const LEDGER_SORT_OPTIONS = Object.freeze([
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'amountMinor:desc', label: 'Amount high to low' },
  { value: 'amountMinor:asc', label: 'Amount low to high' },
]);

export const PAYOUT_ACCOUNT_SORT_OPTIONS = Object.freeze([
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'lastSyncedAt:desc', label: 'Recently synced' },
  { value: 'status:asc', label: 'Status' },
]);

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;
const PAYMENT_SORT_PATTERN =
  /^(createdAt|amountMinor|paidAt)(:(asc|desc))?$/;
const REFUND_SORT_PATTERN = /^(createdAt|amountMinor)(:(asc|desc))?$/;
const LEDGER_SORT_PATTERN = /^(createdAt|amountMinor)(:(asc|desc))?$/;
const PAYOUT_SORT_PATTERN =
  /^(createdAt|amountMinor|processedAt)(:(asc|desc))?$/;
const PAYOUT_ACCOUNT_SORT_PATTERN =
  /^(createdAt|status|lastSyncedAt)(:(asc|desc))?$/;

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function pickQuery(input, keys) {
  const values = {};

  for (const key of keys) {
    values[key] = firstQueryValue(input?.[key]);
  }

  return values;
}

function parsePagination(raw) {
  const errors = {};
  const page =
    raw.page === undefined || raw.page === null || raw.page === ''
      ? 1
      : Number(raw.page);
  const limit =
    raw.limit === undefined || raw.limit === null || raw.limit === ''
      ? FINANCE_PAGE_SIZE
      : Number(raw.limit);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > FINANCE_MAX_PAGE_SIZE) {
    errors.limit = `Choose between 1 and ${FINANCE_MAX_PAGE_SIZE} items per page`;
  }

  return { errors, page, limit };
}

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

function isValidDateFilter(value) {
  if (isCalendarDate(value)) return true;

  return (
    ISO_DATE_TIME_PATTERN.test(value) &&
    !Number.isNaN(new Date(value).getTime())
  );
}

export function isObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

export function expandFinanceDateFilter(value, edge = 'start') {
  const raw = normalizeText(value);

  if (!raw) return '';

  if (isCalendarDate(raw)) {
    return `${raw}T${
      edge === 'end' ? '23:59:59.999' : '00:00:00.000'
    }Z`;
  }

  const date = new Date(raw);

  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString();
}

function applyDateRange(raw, errors, value) {
  const from = normalizeText(raw.from);
  const to = normalizeText(raw.to);

  if (from) {
    if (isValidDateFilter(from)) {
      value.from = from;
    } else {
      errors.from = 'Choose a valid start date';
    }
  }

  if (to) {
    if (isValidDateFilter(to)) {
      value.to = to;
    } else {
      errors.to = 'Choose a valid end date';
    }
  }

  if (
    !errors.from &&
    !errors.to &&
    value.from &&
    value.to &&
    Date.parse(expandFinanceDateFilter(value.from, 'start')) >
      Date.parse(expandFinanceDateFilter(value.to, 'end'))
  ) {
    errors.to = 'The end date must be on or after the start date';
    delete value.to;
  }
}

export function paymentStatusLabel(status) {
  return PAYMENT_STATUS_LABELS[status] || status || 'Payment';
}

export function paymentPurposeLabel(purpose) {
  return (
    PAYMENT_PURPOSE_LABELS[purpose] ||
    purpose ||
    'Full payment'
  );
}

export function paymentProviderLabel(provider) {
  return PAYMENT_PROVIDER_LABELS[provider] || provider || 'Unknown provider';
}

export function paymentMethodLabel(method) {
  return PAYMENT_METHOD_LABELS[method] || method || '—';
}

export function payoutStatusLabel(status) {
  return PAYOUT_STATUS_LABELS[status] || status || 'Payout';
}

export function payoutProviderLabel(provider) {
  return PAYOUT_PROVIDER_LABELS[provider] || provider || 'Unknown provider';
}

export function refundStatusLabel(status) {
  return REFUND_STATUS_LABELS[status] || status || 'Refund';
}

export function refundTriggerLabel(trigger) {
  return REFUND_TRIGGER_LABELS[trigger] || trigger || '—';
}

export function ledgerTypeLabel(type) {
  return LEDGER_TYPE_LABELS[type] || type || 'Entry';
}

export function ledgerDirectionLabel(direction) {
  return LEDGER_DIRECTION_LABELS[direction] || direction || '—';
}

export function ledgerAccountLabel(account) {
  return (
    LEDGER_ACCOUNT_LABELS[account] ||
    account ||
    '—'
  );
}

export function payoutAccountStatusLabel(status) {
  return PAYOUT_ACCOUNT_STATUS_LABELS[status] || status || 'Account';
}

export function formatFinanceDateTime(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';
  return DATE_TIME_FORMAT.format(date);
}

export function majorToMinor(value) {
  const text =
    value === undefined || value === null ? '' : String(value).trim();

  if (!text) return null;

  const number = Number(text);

  if (!Number.isFinite(number) || number < 0) return null;
  return Math.round(number * 100);
}

export function getPaymentReference(payment) {
  const reference = normalizeText(payment?.reference);
  if (reference) return reference;

  const id = typeof payment?.id === 'string' ? payment.id : '';
  return id ? id.slice(-8).toUpperCase() : '';
}

export function getPayoutReference(payout) {
  const reference = normalizeText(payout?.reference);
  if (reference) return reference;

  const id = typeof payout?.id === 'string' ? payout.id : '';
  return id ? id.slice(-8).toUpperCase() : '';
}

export function getRefundReference(refund) {
  const reference = normalizeText(refund?.reference);
  if (reference) return reference;

  const id = typeof refund?.id === 'string' ? refund.id : '';
  return id ? id.slice(-8).toUpperCase() : '';
}

export function refundableMinor(payment) {
  const received =
    Number(payment?.receivedAmountMinor) ||
    Number(payment?.amountMinor) ||
    0;
  const refunded = Number(payment?.refundedAmountMinor) || 0;
  const reserved = Number(payment?.reservedRefundMinor) || 0;
  return Math.max(0, received - refunded - reserved);
}

export function canSyncPayment(payment) {
  return [
    'requires_payment',
    'requires_action',
    'processing',
    'requires_capture',
    'requires_reconciliation',
    'succeeded',
    'partially_refunded',
  ].includes(payment?.status);
}

export function canCancelPayment(payment) {
  return [
    'requires_payment',
    'requires_action',
    'processing',
    'requires_capture',
  ].includes(payment?.status);
}

export function canCapturePayment(payment) {
  return (
    payment?.status === 'requires_capture' &&
    payment?.provider === 'stripe'
  );
}

export function canRefundPayment(payment) {
  return (
    ['succeeded', 'partially_refunded'].includes(payment?.status) &&
    refundableMinor(payment) > 0
  );
}

export function canSettlePayout(payout) {
  return ['pending', 'processing'].includes(payout?.status);
}

export function canCompleteRefund(refund) {
  return (
    refund?.status === 'pending' &&
    (refund?.manual === true ||
      refund?.provider === 'paynow' ||
      refund?.provider === 'manual')
  );
}

export function validateRefundCompletionInput(input = {}) {
  const evidenceReference =
    typeof input.evidenceReference === 'string'
      ? input.evidenceReference.trim()
      : '';
  const errors = {};

  if (!evidenceReference) {
    errors.evidenceReference =
      'Enter the bank or payment-provider evidence reference';
  } else if (evidenceReference.length > 500) {
    errors.evidenceReference =
      'Evidence reference must be 500 characters or fewer';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: evidenceReference ? { evidenceReference } : {},
  };
}

export function validatePaymentListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = pickQuery(input, [
    'status',
    'provider',
    'booking',
    'user',
    'from',
    'to',
    'sortBy',
    'page',
    'limit',
  ]);
  const status = normalizeText(raw.status);
  const provider = normalizeText(raw.provider);
  const sortBy = normalizeText(raw.sortBy) || 'createdAt:desc';
  const pagination = parsePagination(raw);

  if (status) {
    if (PAYMENT_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Unknown payment status';
  }

  if (provider) {
    if (PAYMENT_PROVIDERS.includes(provider)) value.provider = provider;
    else errors.provider = 'Unknown payment provider';
  }

  for (const key of ['booking', 'user']) {
    const id = normalizeText(raw[key]);
    if (!id) continue;

    if (isObjectId(id)) value[key] = id;
    else errors[key] = `Choose a valid ${key}`;
  }

  applyDateRange(raw, errors, value);

  if (!PAYMENT_SORT_PATTERN.test(sortBy)) {
    errors.sortBy = 'Choose a valid sort order';
  } else {
    value.sortBy = sortBy;
  }

  Object.assign(errors, pagination.errors);
  if (!pagination.errors.page) value.page = pagination.page;
  if (!pagination.errors.limit) value.limit = pagination.limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateRefundListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = pickQuery(input, [
    'status',
    'type',
    'sortBy',
    'page',
    'limit',
  ]);
  const status = normalizeText(raw.status);
  const type = normalizeText(raw.type);
  const sortBy = normalizeText(raw.sortBy) || 'createdAt:desc';
  const pagination = parsePagination(raw);

  if (status) {
    if (REFUND_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Unknown refund status';
  }

  if (type) {
    if (REFUND_TRIGGERS.includes(type)) value.type = type;
    else errors.type = 'Unknown refund type';
  }

  if (!REFUND_SORT_PATTERN.test(sortBy)) {
    errors.sortBy = 'Choose a valid sort order';
  } else {
    value.sortBy = sortBy;
  }

  Object.assign(errors, pagination.errors);
  if (!pagination.errors.page) value.page = pagination.page;
  if (!pagination.errors.limit) value.limit = pagination.limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateRefundCreateInput(input = {}) {
  const errors = {};
  const value = {};
  const amountRaw =
    input.amountMinor === undefined ||
    input.amountMinor === null ||
    input.amountMinor === ''
      ? null
      : Number(input.amountMinor);
  const reason = normalizeText(input.reason);

  if (
    amountRaw !== null &&
    (!Number.isInteger(amountRaw) || amountRaw < 1)
  ) {
    errors.amountMinor = 'Enter a whole number of minor units of at least 1';
  } else if (amountRaw !== null) {
    value.amountMinor = amountRaw;
  }

  if (reason.length > 500) {
    errors.reason = 'Reason must be 500 characters or fewer';
  } else if (reason) {
    value.reason = reason;
  }

  value.overridePolicy =
    input.overridePolicy === true || input.overridePolicy === 'true';

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateLedgerListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = pickQuery(input, [
    'type',
    'currency',
    'direction',
    'from',
    'to',
    'sortBy',
    'page',
    'limit',
  ]);
  const type = normalizeText(raw.type);
  const currency = normalizeText(raw.currency);
  const direction = normalizeText(raw.direction);
  const sortBy = normalizeText(raw.sortBy) || 'createdAt:desc';
  const pagination = parsePagination(raw);

  if (type) {
    if (LEDGER_TYPES.includes(type)) value.type = type;
    else errors.type = 'Unknown ledger type';
  }

  if (currency) {
    if (FINANCE_CURRENCIES.includes(currency)) value.currency = currency;
    else errors.currency = 'Unknown currency';
  }

  if (direction) {
    if (LEDGER_DIRECTIONS.includes(direction)) value.direction = direction;
    else errors.direction = 'Unknown direction';
  }

  applyDateRange(raw, errors, value);

  if (!LEDGER_SORT_PATTERN.test(sortBy)) {
    errors.sortBy = 'Choose a valid sort order';
  } else {
    value.sortBy = sortBy;
  }

  Object.assign(errors, pagination.errors);
  if (!pagination.errors.page) value.page = pagination.page;
  if (!pagination.errors.limit) value.limit = pagination.limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validatePayoutListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = pickQuery(input, [
    'status',
    'provider',
    'currency',
    'recipient',
    'from',
    'to',
    'sortBy',
    'page',
    'limit',
  ]);
  const status = normalizeText(raw.status);
  const provider = normalizeText(raw.provider);
  const currency = normalizeText(raw.currency);
  const recipient = normalizeText(raw.recipient);
  const sortBy = normalizeText(raw.sortBy) || 'createdAt:desc';
  const pagination = parsePagination(raw);

  if (status) {
    if (PAYOUT_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Unknown payout status';
  }

  if (provider) {
    if (PAYOUT_PROVIDERS.includes(provider)) value.provider = provider;
    else errors.provider = 'Unknown payout provider';
  }

  if (currency) {
    if (FINANCE_CURRENCIES.includes(currency)) value.currency = currency;
    else errors.currency = 'Unknown currency';
  }

  if (recipient) {
    if (isObjectId(recipient)) value.recipient = recipient;
    else errors.recipient = 'Choose a valid recipient';
  }

  applyDateRange(raw, errors, value);

  if (!PAYOUT_SORT_PATTERN.test(sortBy)) {
    errors.sortBy = 'Choose a valid sort order';
  } else {
    value.sortBy = sortBy;
  }

  Object.assign(errors, pagination.errors);
  if (!pagination.errors.page) value.page = pagination.page;
  if (!pagination.errors.limit) value.limit = pagination.limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validatePayoutCreateInput(input = {}) {
  const errors = {};
  const value = {};
  const recipient = normalizeText(input.recipient);
  const amountMinor = Number(input.amountMinor);
  const currency = normalizeText(input.currency);
  const provider = normalizeText(input.provider);
  const providerAccountId = normalizeText(input.providerAccountId);
  const booking = normalizeText(input.booking);
  const reference = normalizeText(input.reference);
  const notes = normalizeText(input.notes);

  if (!recipient || !isObjectId(recipient)) {
    errors.recipient = 'Choose a recipient';
  } else {
    value.recipient = recipient;
  }

  if (!Number.isInteger(amountMinor) || amountMinor < 1) {
    errors.amountMinor = 'Enter an amount greater than zero';
  } else {
    value.amountMinor = amountMinor;
  }

  if (!FINANCE_CURRENCIES.includes(currency)) {
    errors.currency = 'Choose a currency';
  } else {
    value.currency = currency;
  }

  if (!PAYOUT_PROVIDERS.includes(provider)) {
    errors.provider = 'Choose a payout provider';
  } else {
    value.provider = provider;
  }

  if (provider === 'stripe_connect' && providerAccountId.length > 200) {
    errors.providerAccountId = 'Provider account ID must be 200 characters or fewer';
  } else if (provider === 'stripe_connect' && providerAccountId) {
    value.providerAccountId = providerAccountId;
  }

  if (booking) {
    if (isObjectId(booking)) value.booking = booking;
    else errors.booking = 'Choose a valid booking';
  }

  if (reference.length > 200) {
    errors.reference = 'Reference must be 200 characters or fewer';
  } else if (reference) {
    value.reference = reference;
  }

  if (notes.length > 1000) {
    errors.notes = 'Notes must be 1000 characters or fewer';
  } else if (notes) {
    value.notes = notes;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validatePayoutMarkPaidInput(input = {}) {
  const errors = {};
  const value = {};
  const reference = normalizeText(input.reference);

  if (reference.length > 200) {
    errors.reference = 'Reference must be 200 characters or fewer';
  } else if (reference) {
    value.reference = reference;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validatePayoutFailInput(input = {}) {
  const errors = {};
  const value = {};
  const reason = normalizeText(input.reason);

  if (reason.length > 500) {
    errors.reason = 'Reason must be 500 characters or fewer';
  } else if (reason) {
    value.reason = reason;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validatePayoutAccountListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = pickQuery(input, [
    'status',
    'provider',
    'user',
    'sortBy',
    'page',
    'limit',
  ]);
  const status = normalizeText(raw.status);
  const provider = normalizeText(raw.provider);
  const user = normalizeText(raw.user);
  const sortBy = normalizeText(raw.sortBy) || 'createdAt:desc';
  const pagination = parsePagination(raw);

  if (status) {
    if (PAYOUT_ACCOUNT_STATUSES.includes(status)) value.status = status;
    else errors.status = 'Unknown account status';
  }

  if (provider) {
    if (provider === 'stripe_connect') value.provider = provider;
    else errors.provider = 'Unknown payout account provider';
  }

  if (user) {
    if (isObjectId(user)) value.user = user;
    else errors.user = 'Choose a valid user';
  }

  if (!PAYOUT_ACCOUNT_SORT_PATTERN.test(sortBy)) {
    errors.sortBy = 'Choose a valid sort order';
  } else {
    value.sortBy = sortBy;
  }

  Object.assign(errors, pagination.errors);
  if (!pagination.errors.page) value.page = pagination.page;
  if (!pagination.errors.limit) value.limit = pagination.limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validatePayoutAccountOnboardingInput(input = {}) {
  const errors = {};
  const value = {};
  const user = normalizeText(input.user);

  if (user) {
    if (isObjectId(user)) value.user = user;
    else errors.user = 'Choose a valid user';
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}
