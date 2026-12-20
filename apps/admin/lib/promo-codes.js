// Promotion-code helpers shared by the admin BFF and browser UI.
//
// The API owns promotion-code persistence, uniqueness and redemption. These
// helpers mirror its validation rules, translate form values to API payloads
// and back, and present promotion state consistently across the admin.

import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import { formatFinanceDateTime } from './finance.js';

export const PROMO_CODE_PAGE_SIZE = 25;
export const PROMO_CODE_MAX_PAGE_SIZE = 100;

export const PROMO_DISCOUNT_TYPES = Object.freeze(['percentage', 'fixed']);

export const PROMO_DISCOUNT_TYPE_LABELS = Object.freeze({
  percentage: 'Percentage',
  fixed: 'Fixed amount',
});

export const PROMO_CURRENCIES = Object.freeze(['USD', 'ZiG']);

export const PROMO_CODE_PATTERN = /^[A-Za-z0-9_-]{3,50}$/;
export const PROMO_CODE_OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
export const PROMO_CODE_MAX_DESCRIPTION_LENGTH = 500;

export const PROMO_CODE_STATUSES = Object.freeze([
  'active',
  'scheduled',
  'expired',
  'inactive',
]);

export const PROMO_CODE_STATUS_LABELS = Object.freeze({
  active: 'Active',
  scheduled: 'Scheduled',
  expired: 'Expired',
  inactive: 'Inactive',
});

export const PROMO_CODE_STATUS_TONES = Object.freeze({
  active: 'positive',
  scheduled: 'warning',
  expired: 'neutral',
  inactive: 'neutral',
});

const PROMO_CODE_ERROR_MESSAGES = Object.freeze({
  PROMO_CODE_NOT_FOUND:
    'That promotion code no longer exists. Reload the list and try again.',
  PROMO_CODE_DUPLICATE: 'Promotion code already exists',
  PROMO_CODE_INVALID:
    'Check the promotion details and try again. A percentage cannot exceed 100, and a fixed discount must be a whole number of minor units.',
  VALIDATION_ERROR: 'Check the highlighted fields and try again.',
  PERMISSION_DENIED: 'You do not have permission to manage promotion codes.',
});

export const EMPTY_PROMO_CODE_FORM = Object.freeze({
  code: '',
  description: '',
  discountType: 'percentage',
  value: '',
  currency: 'USD',
  minSpendMinor: '',
  maxDiscountMinor: '',
  usageLimit: '',
  perUserLimit: '',
  firstBookingOnly: false,
  validFrom: '',
  validUntil: '',
  appliesToTours: '',
  active: true,
});

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function trimmedText(value) {
  if (value === undefined || value === null) return '';
  return typeof value === 'string' ? value.trim() : String(value).trim();
}

function parseBoolean(value) {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return undefined;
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

function normalizeDateField(value) {
  if (isBlank(value)) return { iso: null };

  if (typeof value !== 'string' && !(value instanceof Date)) {
    return { iso: undefined };
  }

  const date = value instanceof Date ? value : new Date(value.trim());

  if (Number.isNaN(date.getTime())) return { iso: undefined };

  return { iso: date.toISOString() };
}

function tourTokens(value) {
  if (value === undefined || value === null || value === '') return [];

  if (Array.isArray(value)) {
    if (value.some((entry) => typeof entry !== 'string')) return null;
    return value.map((entry) => entry.trim()).filter(Boolean);
  }

  if (typeof value !== 'string') return null;

  return value
    .split(/[\s,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

// Parse the comma/whitespace separated tour scope used by the form. Duplicate
// tokens are removed while order is retained. Id validity is checked by the
// validators because callers need the token list to report duplicates.
export function parseTourIds(value) {
  const tokens = tourTokens(value);

  if (!tokens) return [];

  return [...new Set(tokens)];
}

export function isPromoCodeId(value) {
  return (
    typeof value === 'string' && PROMO_CODE_OBJECT_ID_PATTERN.test(value)
  );
}

export function promoCodeErrorMessage(errorCode, fallback) {
  if (errorCode === 'PROMO_CODE_INVALID' && fallback) return fallback;
  return (
    PROMO_CODE_ERROR_MESSAGES[errorCode] ||
    fallback ||
    'We could not complete that promotion-code change. Please try again.'
  );
}

export function validatePromoCodeListQuery(input = {}) {
  const errors = {};
  const value = {};
  const raw = {
    active: firstQueryValue(input?.active),
    code: firstQueryValue(input?.code),
    currency: firstQueryValue(input?.currency),
    page: firstQueryValue(input?.page),
    limit: firstQueryValue(input?.limit),
  };

  if (!isBlank(raw.active)) {
    const active = parseBoolean(raw.active);

    if (active === undefined) errors.active = 'Choose a valid active status';
    else value.active = active;
  }

  const code = trimmedText(raw.code);

  if (code) {
    if (code.length > 50) errors.code = 'Search for 50 characters or fewer';
    else value.code = code;
  }

  const currency = trimmedText(raw.currency);

  if (currency) {
    if (PROMO_CURRENCIES.includes(currency)) value.currency = currency;
    else errors.currency = 'Choose USD or ZiG';
  }

  const page = isBlank(raw.page) ? 1 : parseInteger(raw.page);
  const limit = isBlank(raw.limit)
    ? PROMO_CODE_PAGE_SIZE
    : parseInteger(raw.limit);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > PROMO_CODE_MAX_PAGE_SIZE
  ) {
    errors.limit = `Choose between 1 and ${PROMO_CODE_MAX_PAGE_SIZE} items per page`;
  }

  if (!errors.page) value.page = page;
  if (!errors.limit) value.limit = limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

// Build the query string sent to /v1/admin/promo-codes from a validated
// list-query value. Exported so the BFF and tests use the same filter names.
export function buildPromoCodeListQuery(value = {}) {
  const params = new URLSearchParams();
  const page = Number(value.page) || 1;
  const limit = Number(value.limit) || PROMO_CODE_PAGE_SIZE;

  params.set('page', String(page));
  params.set('limit', String(limit));

  if (value.active === true || value.active === false) {
    params.set('active', String(value.active));
  }
  if (value.code) params.set('code', String(value.code));
  if (value.currency) params.set('currency', String(value.currency));

  return params.toString();
}

function validateDescriptionField(raw, errors, value) {
  if (raw === undefined || raw === null) {
    value.description = null;
    return;
  }

  if (typeof raw !== 'string') {
    errors.description = 'Enter a description of up to 500 characters';
    return;
  }

  const description = raw.trim();

  if (description.length > PROMO_CODE_MAX_DESCRIPTION_LENGTH) {
    errors.description = `Keep the description to ${PROMO_CODE_MAX_DESCRIPTION_LENGTH} characters or fewer`;
    return;
  }

  value.description = description || null;
}

function validateDiscountTypeField(raw, errors, value) {
  if (!PROMO_DISCOUNT_TYPES.includes(raw)) {
    errors.discountType = 'Choose a percentage or fixed discount';
    return;
  }

  value.discountType = raw;
}

function validateValueField(raw, errors, value, { required = false } = {}) {
  if (isBlank(raw)) {
    if (required) errors.value = 'Enter a discount value';
    return;
  }

  const number = parseInteger(raw);

  if (!Number.isInteger(number)) {
    errors.value = 'Enter a whole number for the discount value';
    return;
  }

  if (number < 1) {
    errors.value = 'Discount value must be at least 1';
    return;
  }

  if (value.discountType === 'percentage' && number > 100) {
    errors.value = 'Percentage discounts cannot exceed 100';
    return;
  }

  value.value = number;
}

function validateCurrencyField(raw, errors, value) {
  if (!PROMO_CURRENCIES.includes(raw)) {
    errors.currency = 'Choose USD or ZiG';
    return;
  }

  value.currency = raw;
}

function validateMinSpendField(raw, errors, value) {
  if (isBlank(raw)) {
    value.minSpendMinor = 0;
    return;
  }

  const number = parseInteger(raw);

  if (!Number.isInteger(number) || number < 0) {
    errors.minSpendMinor =
      'Minimum spend must be a whole number of minor units (0 or more)';
    return;
  }

  value.minSpendMinor = number;
}

function validateMaxDiscountField(raw, errors, value) {
  if (isBlank(raw)) {
    value.maxDiscountMinor = null;
    return;
  }

  const number = parseInteger(raw);

  if (!Number.isInteger(number) || number < 1) {
    errors.maxDiscountMinor =
      'Maximum discount must be a whole number of minor units (1 or more), or left blank';
    return;
  }

  if (value.discountType === 'fixed') {
    errors.maxDiscountMinor =
      'A maximum discount only applies to percentage promotions';
    return;
  }

  value.maxDiscountMinor = number;
}

function validateLimitField(field, raw, errors, value, label) {
  if (isBlank(raw)) {
    value[field] = null;
    return;
  }

  const number = parseInteger(raw);

  if (!Number.isInteger(number) || number < 1) {
    errors[field] =
      `${label} must be a whole number of at least 1, or left blank for unlimited`;
    return;
  }

  value[field] = number;
}

function validateBooleanField(field, raw, errors, value, fallback, label) {
  if (raw === undefined) {
    value[field] = fallback;
    return;
  }

  if (typeof raw !== 'boolean') {
    errors[field] = `${label} must be true or false`;
    return;
  }

  value[field] = raw;
}

function validateDateField(field, raw, errors, value, label) {
  const { iso } = normalizeDateField(raw);

  if (iso === undefined) {
    errors[field] = `Enter a valid ${label}`;
    return;
  }

  value[field] = iso;
}

function validateToursField(raw, errors, value) {
  const tokens = tourTokens(raw);

  if (tokens === null) {
    errors.appliesToTours =
      'Enter tour IDs as 24-character hexadecimal strings, separated by commas';
    return;
  }

  if (tokens.length === 0) {
    value.appliesToTours = [];
    return;
  }

  const invalid = tokens.some(
    (token) => !PROMO_CODE_OBJECT_ID_PATTERN.test(token)
  );
  const duplicate = new Set(tokens).size !== tokens.length;

  if (invalid) {
    errors.appliesToTours =
      'Enter tour IDs as 24-character hexadecimal strings, separated by commas';
    return;
  }

  if (duplicate) {
    errors.appliesToTours = 'Remove duplicate tour IDs from the tour scope';
    return;
  }

  value.appliesToTours = [...new Set(tokens)];
}

function validateValidWindow(value, errors) {
  if (!value.validFrom || !value.validUntil) return;

  if (
    new Date(value.validFrom).getTime() >= new Date(value.validUntil).getTime()
  ) {
    errors.validUntil = 'The end date must be after the start date';
  }
}

function requireObject(input) {
  return input && typeof input === 'object' && !Array.isArray(input)
    ? input
    : {};
}

// Validate the create/edit form. `mode: 'edit'` treats the code as read-only
// and never includes it in the payload because the API's PATCH body has no
// code field. The returned `value` is ready to send to the API.
export function validatePromoCodeForm(input = {}, { mode = 'create' } = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};
  const editing = mode === 'edit';

  if (!editing) {
    const code = trimmedText(source.code);

    if (!code) {
      errors.code = 'Enter a promotion code';
    } else if (!PROMO_CODE_PATTERN.test(code)) {
      errors.code =
        'Use 3–50 letters, numbers, underscores or hyphens for the code';
    } else {
      value.code = code.toUpperCase();
    }
  }

  validateDescriptionField(source.description, errors, value);
  validateDiscountTypeField(source.discountType, errors, value);
  validateValueField(source.value, errors, value, { required: true });
  validateCurrencyField(source.currency, errors, value);
  validateMinSpendField(source.minSpendMinor, errors, value);
  validateMaxDiscountField(source.maxDiscountMinor, errors, value);
  validateLimitField('usageLimit', source.usageLimit, errors, value, 'Usage limit');
  validateLimitField(
    'perUserLimit',
    source.perUserLimit,
    errors,
    value,
    'Per-user limit'
  );
  validateBooleanField(
    'firstBookingOnly',
    source.firstBookingOnly,
    errors,
    value,
    false,
    'First-booking only'
  );
  validateBooleanField(
    'active',
    source.active,
    errors,
    value,
    true,
    'Active status'
  );
  validateDateField('validFrom', source.validFrom, errors, value, 'start date and time');
  validateDateField('validUntil', source.validUntil, errors, value, 'end date and time');
  validateToursField(source.appliesToTours, errors, value);
  validateValidWindow(value, errors);

  return { valid: Object.keys(errors).length === 0, errors, value };
}

// Validate a partial PATCH body. Only fields present on the input are sent;
// `code` is ignored because it is immutable. Cross-field rules that depend on
// a stored value the BFF does not have (for example switching a percentage
// code to fixed while an old cap exists) are left for the API to enforce.
export function validatePromoCodeUpdate(input = {}) {
  const source = requireObject(input);
  const errors = {};
  const value = {};
  const has = (key) =>
    Object.prototype.hasOwnProperty.call(source, key) &&
    source[key] !== undefined;

  if (has('code')) {
    // Never forward `code`; the API's PATCH schema does not accept it.
  }

  if (has('description')) {
    validateDescriptionField(source.description, errors, value);
  }
  if (has('discountType')) {
    validateDiscountTypeField(source.discountType, errors, value);
  }
  if (has('value')) {
    validateValueField(source.value, errors, value, { required: true });
  }
  if (has('currency')) {
    validateCurrencyField(source.currency, errors, value);
  }
  if (has('minSpendMinor')) {
    validateMinSpendField(source.minSpendMinor, errors, value);
  }
  if (has('maxDiscountMinor')) {
    validateMaxDiscountField(source.maxDiscountMinor, errors, value);
  }
  if (has('usageLimit')) {
    validateLimitField('usageLimit', source.usageLimit, errors, value, 'Usage limit');
  }
  if (has('perUserLimit')) {
    validateLimitField(
      'perUserLimit',
      source.perUserLimit,
      errors,
      value,
      'Per-user limit'
    );
  }
  if (has('firstBookingOnly')) {
    validateBooleanField(
      'firstBookingOnly',
      source.firstBookingOnly,
      errors,
      value,
      false,
      'First-booking only'
    );
  }
  if (has('active')) {
    validateBooleanField(
      'active',
      source.active,
      errors,
      value,
      true,
      'Active status'
    );
  }
  if (has('validFrom')) {
    validateDateField('validFrom', source.validFrom, errors, value, 'start date and time');
  }
  if (has('validUntil')) {
    validateDateField('validUntil', source.validUntil, errors, value, 'end date and time');
  }
  if (has('appliesToTours')) {
    validateToursField(source.appliesToTours, errors, value);
  }

  validateValidWindow(value, errors);

  if (Object.keys(value).length === 0 && Object.keys(errors).length === 0) {
    errors._form = 'Choose at least one field to update';
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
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

export function toFormValues(promo) {
  const source = promo && typeof promo === 'object' ? promo : {};
  const stringValue = (value) =>
    value === null || value === undefined ? '' : String(value);

  return {
    code: typeof source.code === 'string' ? source.code : '',
    description: typeof source.description === 'string' ? source.description : '',
    discountType: PROMO_DISCOUNT_TYPES.includes(source.discountType)
      ? source.discountType
      : 'percentage',
    value: stringValue(source.value),
    currency: PROMO_CURRENCIES.includes(source.currency)
      ? source.currency
      : 'USD',
    minSpendMinor: stringValue(source.minSpendMinor),
    maxDiscountMinor: stringValue(source.maxDiscountMinor),
    usageLimit: stringValue(source.usageLimit),
    perUserLimit: stringValue(source.perUserLimit),
    firstBookingOnly: source.firstBookingOnly === true,
    validFrom: toDateTimeLocal(source.validFrom),
    validUntil: toDateTimeLocal(source.validUntil),
    appliesToTours: Array.isArray(source.appliesToTours)
      ? source.appliesToTours
          .map((tour) =>
            typeof tour === 'string'
              ? tour
              : tour && typeof tour === 'object'
                ? tour.id || tour._id || ''
                : ''
          )
          .filter(Boolean)
          .join(', ')
      : '',
    active: source.active !== false,
  };
}

// Validate the form and return the API payload. Throws an Error carrying the
// field map in `errors` when validation fails.
export function toApiPayload(input, options = {}) {
  const result =
    options?.mode === 'update'
      ? validatePromoCodeUpdate(input)
      : validatePromoCodeForm(input, options);

  if (!result.valid) {
    const error = new Error(
      Object.values(result.errors)[0] || 'Check the promotion code details'
    );
    error.name = 'PromoCodeValidationError';
    error.errors = result.errors;
    throw error;
  }

  return result.value;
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

function finiteNumberOr(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback;

  const number = Number(value);

  return Number.isFinite(number) ? number : fallback;
}

function nullableNumber(value) {
  if (value === null || value === undefined || value === '') return null;

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

// Normalise either a serialized API model (`id`) or a raw Mongoose document
// (`_id`). Timestamps may be absent because the API's toJSON plugin strips
// them from newly-mutated entities, so they are always optional.
export function normalizePromoCode(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};

  return {
    id: entityId(source),
    code: typeof source.code === 'string' ? source.code.trim().toUpperCase() : '',
    description:
      typeof source.description === 'string' ? source.description : null,
    discountType: PROMO_DISCOUNT_TYPES.includes(source.discountType)
      ? source.discountType
      : 'percentage',
    value: finiteNumberOr(source.value, 0),
    currency: PROMO_CURRENCIES.includes(source.currency)
      ? source.currency
      : 'USD',
    minSpendMinor: finiteNumberOr(source.minSpendMinor, 0),
    maxDiscountMinor: nullableNumber(source.maxDiscountMinor),
    usageLimit: nullableNumber(source.usageLimit),
    perUserLimit: nullableNumber(source.perUserLimit),
    firstBookingOnly: source.firstBookingOnly === true,
    validFrom: dateText(source.validFrom),
    validUntil: dateText(source.validUntil),
    appliesToTours: Array.isArray(source.appliesToTours)
      ? [
          ...new Set(
            source.appliesToTours.map((tour) => entityId(tour)).filter(Boolean)
          ),
        ]
      : [],
    active: source.active !== false,
    usedCount: Math.max(0, finiteNumberOr(source.usedCount, 0)),
    createdAt: dateText(source.createdAt),
    updatedAt: dateText(source.updatedAt),
  };
}

export function promoCodeStatus(promo, now = Date.now()) {
  if (!promo || promo.active === false) return 'inactive';

  const nowMs = now instanceof Date ? now.getTime() : Number(now);

  if (!Number.isFinite(nowMs)) return 'active';

  const from = promo.validFrom ? new Date(promo.validFrom).getTime() : null;
  const until = promo.validUntil ? new Date(promo.validUntil).getTime() : null;

  if (from !== null && Number.isFinite(from) && from > nowMs) return 'scheduled';
  if (until !== null && Number.isFinite(until) && until < nowMs) return 'expired';

  return 'active';
}

export function promoCodeStatusLabel(status) {
  return PROMO_CODE_STATUS_LABELS[status] || 'Inactive';
}

// Percentage discounts are shown as `12%`; fixed discounts are stored by the
// API in minor units and are rendered as money in the promotion currency.
export function formatPromoDiscount(promo) {
  const value = Number(promo?.value);

  if (!Number.isFinite(value)) return '';

  if (promo?.discountType === 'fixed') {
    return formatMinorAmount(value, promo?.currency || 'USD');
  }

  return `${value}%`;
}

export function formatPromoValidity(promo) {
  const from = promo?.validFrom ? formatFinanceDateTime(promo.validFrom) : '';
  const until = promo?.validUntil
    ? formatFinanceDateTime(promo.validUntil)
    : '';

  if (from && until) return `${from} – ${until}`;
  if (from) return `Starts ${from}`;
  if (until) return `Ends ${until}`;
  return 'No validity window';
}

export function formatPromoUsage(promo) {
  const used = Math.max(0, Number(promo?.usedCount) || 0);

  if (promo?.usageLimit === null || promo?.usageLimit === undefined) {
    return `${used} used · Unlimited`;
  }

  return `${used} / ${promo.usageLimit} used`;
}
