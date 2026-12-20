import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EMPTY_PROMO_CODE_FORM,
  PROMO_CODE_MAX_PAGE_SIZE,
  PROMO_CODE_PAGE_SIZE,
  buildPromoCodeListQuery,
  formatPromoDiscount,
  formatPromoUsage,
  formatPromoValidity,
  isPromoCodeId,
  normalizePromoCode,
  parseTourIds,
  promoCodeErrorMessage,
  promoCodeStatus,
  toApiPayload,
  toDateTimeLocal,
  toFormValues,
  validatePromoCodeForm,
  validatePromoCodeListQuery,
  validatePromoCodeUpdate,
} from '../../lib/promo-codes.js';

const TOUR_ID = 'a'.repeat(24);
const TOUR_ID_2 = 'b'.repeat(24);

function validForm(overrides = {}) {
  return {
    ...EMPTY_PROMO_CODE_FORM,
    code: 'summer_10',
    description: '  Summer sale  ',
    discountType: 'percentage',
    value: '10',
    currency: 'USD',
    minSpendMinor: '5000',
    maxDiscountMinor: '2000',
    usageLimit: '100',
    perUserLimit: '2',
    firstBookingOnly: true,
    validFrom: '2026-12-01T10:00',
    validUntil: '2026-12-31T10:00',
    appliesToTours: `${TOUR_ID}, ${TOUR_ID_2}`,
    active: true,
    ...overrides,
  };
}

test('promo list validator applies defaults and mirrors API filters', () => {
  const defaults = validatePromoCodeListQuery({});

  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    page: 1,
    limit: PROMO_CODE_PAGE_SIZE,
  });
  assert.equal(PROMO_CODE_PAGE_SIZE, 25);

  const filters = validatePromoCodeListQuery({
    active: 'true',
    code: '  save  ',
    currency: 'ZiG',
    page: '2',
    limit: '10',
  });

  assert.equal(filters.valid, true);
  assert.deepEqual(filters.value, {
    active: true,
    code: 'save',
    currency: 'ZiG',
    page: 2,
    limit: 10,
  });

  assert.equal(validatePromoCodeListQuery({ active: 'false' }).value.active, false);
  assert.equal(validatePromoCodeListQuery({ active: false }).value.active, false);
  assert.equal(validatePromoCodeListQuery({ active: true }).value.active, true);

  assert.ok(validatePromoCodeListQuery({ active: 'yes' }).errors.active);
  assert.ok(validatePromoCodeListQuery({ currency: 'EUR' }).errors.currency);
  assert.ok(validatePromoCodeListQuery({ code: 'x'.repeat(51) }).errors.code);
  assert.ok(validatePromoCodeListQuery({ page: '0' }).errors.page);
  assert.ok(validatePromoCodeListQuery({ page: '1.5' }).errors.page);
  assert.ok(validatePromoCodeListQuery({ limit: '0' }).errors.limit);
  assert.ok(
    validatePromoCodeListQuery({ limit: String(PROMO_CODE_MAX_PAGE_SIZE + 1) })
      .errors.limit
  );
  assert.equal(
    validatePromoCodeListQuery({ limit: String(PROMO_CODE_MAX_PAGE_SIZE) }).valid,
    true
  );
});

test('promo list query builder emits the API filter names', () => {
  const query = buildPromoCodeListQuery({
    active: false,
    code: 'save',
    currency: 'USD',
    page: 2,
    limit: 10,
  });
  const params = new URLSearchParams(query);

  assert.equal(params.get('page'), '2');
  assert.equal(params.get('limit'), '10');
  assert.equal(params.get('active'), 'false');
  assert.equal(params.get('code'), 'save');
  assert.equal(params.get('currency'), 'USD');
  assert.equal(
    buildPromoCodeListQuery({ page: 1, limit: 25 }),
    'page=1&limit=25'
  );
});

test('create form validation normalizes all fields into an API payload', () => {
  const result = validatePromoCodeForm(validForm());

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.value.code, 'SUMMER_10');
  assert.equal(result.value.description, 'Summer sale');
  assert.equal(result.value.discountType, 'percentage');
  assert.equal(result.value.value, 10);
  assert.equal(result.value.currency, 'USD');
  assert.equal(result.value.minSpendMinor, 5000);
  assert.equal(result.value.maxDiscountMinor, 2000);
  assert.equal(result.value.usageLimit, 100);
  assert.equal(result.value.perUserLimit, 2);
  assert.equal(result.value.firstBookingOnly, true);
  assert.equal(result.value.active, true);
  assert.equal(result.value.validFrom, new Date('2026-12-01T10:00').toISOString());
  assert.equal(result.value.validUntil, new Date('2026-12-31T10:00').toISOString());
  assert.deepEqual(result.value.appliesToTours, [TOUR_ID, TOUR_ID_2]);
  assert.equal(result.value.code, toApiPayload(validForm()).code);
});

test('create form validation fills API defaults and nullable fields', () => {
  const result = validatePromoCodeForm({
    code: 'SAVE-5',
    discountType: 'fixed',
    value: 500,
    currency: 'USD',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    code: 'SAVE-5',
    description: null,
    discountType: 'fixed',
    value: 500,
    currency: 'USD',
    minSpendMinor: 0,
    maxDiscountMinor: null,
    usageLimit: null,
    perUserLimit: null,
    firstBookingOnly: false,
    active: true,
    validFrom: null,
    validUntil: null,
    appliesToTours: [],
  });

  const blanks = validatePromoCodeForm(
    validForm({
      maxDiscountMinor: '',
      usageLimit: '',
      perUserLimit: '',
      minSpendMinor: '',
      validFrom: '',
      validUntil: '',
      description: '   ',
      appliesToTours: '',
    })
  );

  assert.equal(blanks.valid, true);
  assert.equal(blanks.value.maxDiscountMinor, null);
  assert.equal(blanks.value.usageLimit, null);
  assert.equal(blanks.value.perUserLimit, null);
  assert.equal(blanks.value.minSpendMinor, 0);
  assert.equal(blanks.value.validFrom, null);
  assert.equal(blanks.value.validUntil, null);
  assert.equal(blanks.value.description, null);
  assert.deepEqual(blanks.value.appliesToTours, []);
});

test('create form validation enforces code, discount and numeric rules', () => {
  assert.ok(validatePromoCodeForm(validForm({ code: 'ab' })).errors.code);
  assert.ok(validatePromoCodeForm(validForm({ code: 'bad code' })).errors.code);
  assert.ok(validatePromoCodeForm(validForm({ code: 'x'.repeat(51) })).errors.code);
  assert.ok(validatePromoCodeForm(validForm({ code: '' })).errors.code);
  assert.equal(
    validatePromoCodeForm(validForm({ code: 'A-1_test' })).valid,
    true
  );

  assert.ok(validatePromoCodeForm(validForm({ value: '101' })).errors.value);
  assert.equal(validatePromoCodeForm(validForm({ value: '100' })).valid, true);
  assert.ok(validatePromoCodeForm(validForm({ value: '1.5' })).errors.value);
  assert.ok(validatePromoCodeForm(validForm({ value: '0' })).errors.value);
  assert.ok(validatePromoCodeForm(validForm({ value: '' })).errors.value);
  assert.ok(validatePromoCodeForm(validForm({ value: '-5' })).errors.value);

  const fixed = validatePromoCodeForm(
    validForm({
      discountType: 'fixed',
      value: '500',
      maxDiscountMinor: '',
    })
  );
  assert.equal(fixed.valid, true);
  assert.equal(fixed.value.value, 500);
  assert.equal(fixed.value.maxDiscountMinor, null);

  const fixedCap = validatePromoCodeForm(
    validForm({ discountType: 'fixed', value: '500', maxDiscountMinor: '250' })
  );
  assert.ok(fixedCap.errors.maxDiscountMinor);

  assert.ok(validatePromoCodeForm(validForm({ currency: 'EUR' })).errors.currency);
  assert.ok(
    validatePromoCodeForm(validForm({ discountType: 'bogus' })).errors.discountType
  );
  assert.ok(
    validatePromoCodeForm(validForm({ maxDiscountMinor: '0' })).errors
      .maxDiscountMinor
  );
  assert.ok(
    validatePromoCodeForm(validForm({ minSpendMinor: '-1' })).errors.minSpendMinor
  );
  assert.ok(
    validatePromoCodeForm(validForm({ usageLimit: '0' })).errors.usageLimit
  );
  assert.ok(
    validatePromoCodeForm(validForm({ perUserLimit: '2.5' })).errors.perUserLimit
  );
  assert.ok(
    validatePromoCodeForm(validForm({ description: 'x'.repeat(501) })).errors
      .description
  );
  assert.equal(
    validatePromoCodeForm(validForm({ description: 'x'.repeat(500) })).valid,
    true
  );
});

test('create form validation enforces the validity window and tour scope', () => {
  assert.ok(
    validatePromoCodeForm(
      validForm({
        validFrom: '2026-12-31T10:00',
        validUntil: '2026-12-01T10:00',
      })
    ).errors.validUntil
  );
  assert.ok(
    validatePromoCodeForm(
      validForm({ validFrom: '2026-12-01T10:00', validUntil: '2026-12-01T10:00' })
    ).errors.validUntil
  );
  assert.ok(
    validatePromoCodeForm(validForm({ validFrom: 'not-a-date' })).errors.validFrom
  );
  assert.ok(
    validatePromoCodeForm(validForm({ validUntil: 'not-a-date' })).errors
      .validUntil
  );

  assert.ok(
    validatePromoCodeForm(validForm({ appliesToTours: 'not-a-tour-id' })).errors
      .appliesToTours
  );
  assert.ok(
    validatePromoCodeForm(
      validForm({ appliesToTours: `${TOUR_ID}\n${TOUR_ID}` })
    ).errors.appliesToTours
  );
  assert.deepEqual(
    validatePromoCodeForm(validForm({ appliesToTours: [TOUR_ID] })).value
      .appliesToTours,
    [TOUR_ID]
  );
  assert.deepEqual(parseTourIds(`${TOUR_ID}, ${TOUR_ID_2} ${TOUR_ID}`), [
    TOUR_ID,
    TOUR_ID_2,
  ]);
  assert.equal(isPromoCodeId(TOUR_ID), true);
  assert.equal(isPromoCodeId('nope'), false);
});

test('edit form validation omits the readonly code and partial updates forward only sent fields', () => {
  const edit = validatePromoCodeForm(
    validForm({ code: 'ignored-code' }),
    { mode: 'edit' }
  );

  assert.equal(edit.valid, true);
  assert.equal(edit.value.code, undefined);

  const noCode = validForm({ code: '' });
  assert.equal(
    validatePromoCodeForm(noCode, { mode: 'edit' }).valid,
    true
  );
  assert.ok(validatePromoCodeForm(noCode).errors.code);

  assert.deepEqual(validatePromoCodeUpdate({ active: false }), {
    valid: true,
    errors: {},
    value: { active: false },
  });
  assert.deepEqual(validatePromoCodeUpdate({ appliesToTours: [] }).value, {
    appliesToTours: [],
  });
  assert.deepEqual(validatePromoCodeUpdate({ maxDiscountMinor: null }).value, {
    maxDiscountMinor: null,
  });
  assert.equal(
    validatePromoCodeUpdate({ discountType: 'percentage', value: '101' }).errors
      .value,
    'Percentage discounts cannot exceed 100'
  );
  assert.ok(
    validatePromoCodeUpdate({ discountType: 'fixed', maxDiscountMinor: 250 })
      .errors.maxDiscountMinor
  );
  assert.ok(validatePromoCodeUpdate({ value: '' }).errors.value);
  assert.ok(validatePromoCodeUpdate({ code: 'NEWCODE' }).errors._form);
  assert.ok(validatePromoCodeUpdate({}).errors._form);
  assert.ok(
    validatePromoCodeUpdate({ validFrom: '2026-12-02T00:00', validUntil: '2026-12-01T00:00' })
      .errors.validUntil
  );
  assert.ok(
    validatePromoCodeUpdate({ appliesToTours: [TOUR_ID, TOUR_ID] }).errors
      .appliesToTours
  );
  assert.ok(validatePromoCodeUpdate({ active: 'yes' }).errors.active);

  const stripped = validatePromoCodeUpdate({ code: 'NEWCODE', active: false });
  assert.equal(stripped.valid, true);
  assert.equal('code' in stripped.value, false);
  assert.equal(stripped.value.active, false);
});

test('toApiPayload throws with a field map when the form is invalid', () => {
  const payload = toApiPayload(validForm());
  assert.equal(payload.code, 'SUMMER_10');

  assert.throws(
    () => toApiPayload(validForm({ value: '101' })),
    (error) => {
      assert.equal(error.name, 'PromoCodeValidationError');
      assert.ok(error.errors.value);
      return true;
    }
  );
  assert.deepEqual(toApiPayload({ active: true }, { mode: 'update' }), {
    active: true,
  });
});

test('toFormValues and normalizePromoCode handle id/_id, nullable fields and missing timestamps', () => {
  const isoFrom = '2026-12-01T10:00:00.000Z';
  const isoUntil = '2026-12-31T10:00:00.000Z';
  const normalized = normalizePromoCode({
    _id: TOUR_ID_2,
    code: 'save10',
    description: null,
    discountType: 'percentage',
    value: 10,
    currency: 'USD',
    minSpendMinor: 0,
    maxDiscountMinor: null,
    usageLimit: null,
    perUserLimit: 2,
    firstBookingOnly: false,
    validFrom: isoFrom,
    validUntil: isoUntil,
    appliesToTours: [{ _id: TOUR_ID, name: 'Falls' }, TOUR_ID_2],
    active: true,
    usedCount: 3,
  });

  assert.equal(normalized.id, TOUR_ID_2);
  assert.equal(normalized.code, 'SAVE10');
  assert.equal(normalized.createdAt, null);
  assert.equal(normalized.updatedAt, null);
  assert.deepEqual(normalized.appliesToTours, [TOUR_ID, TOUR_ID_2]);

  const withId = normalizePromoCode({
    id: TOUR_ID,
    code: 'X',
    discountType: 'fixed',
    value: 500,
    currency: 'ZiG',
  });
  assert.equal(withId.id, TOUR_ID);
  assert.equal(withId.description, null);
  assert.equal(withId.maxDiscountMinor, null);
  assert.equal(withId.usageLimit, null);
  assert.equal(withId.firstBookingOnly, false);
  assert.equal(withId.usedCount, 0);
  assert.equal(withId.active, true);

  const form = toFormValues(normalized);

  assert.equal(form.code, 'SAVE10');
  assert.equal(form.description, '');
  assert.equal(form.value, '10');
  assert.equal(form.maxDiscountMinor, '');
  assert.equal(form.usageLimit, '');
  assert.equal(form.perUserLimit, '2');
  assert.equal(form.firstBookingOnly, false);
  assert.equal(form.active, true);
  assert.equal(form.minSpendMinor, '0');
  assert.equal(form.validFrom, toDateTimeLocal(isoFrom));
  assert.equal(form.validUntil, toDateTimeLocal(isoUntil));
  assert.equal(form.appliesToTours, `${TOUR_ID}, ${TOUR_ID_2}`);

  const roundTrip = validatePromoCodeForm(
    { ...form, code: 'SAVE10' },
    { mode: 'edit' }
  );
  assert.equal(roundTrip.valid, true);
  assert.equal(roundTrip.value.validFrom, isoFrom);
  assert.equal(roundTrip.value.validUntil, isoUntil);
  assert.equal(toDateTimeLocal(''), '');
  assert.equal(toDateTimeLocal('not-a-date'), '');
});

test('promo presentation helpers format discounts, validity, usage and state', () => {
  assert.equal(formatPromoDiscount({ discountType: 'percentage', value: 12 }), '12%');
  assert.equal(
    formatPromoDiscount({ discountType: 'fixed', value: 500, currency: 'USD' }),
    '$5.00'
  );
  assert.equal(
    formatPromoDiscount({ discountType: 'fixed', value: 500, currency: 'ZiG' }),
    'ZiG 5.00'
  );

  const now = Date.UTC(2026, 11, 15);
  assert.equal(promoCodeStatus({ active: false }, now), 'inactive');
  assert.equal(
    promoCodeStatus(
      { active: true, validFrom: '2026-12-20T00:00:00.000Z' },
      now
    ),
    'scheduled'
  );
  assert.equal(
    promoCodeStatus(
      { active: true, validUntil: '2026-12-01T00:00:00.000Z' },
      now
    ),
    'expired'
  );
  assert.equal(
    promoCodeStatus(
      {
        active: true,
        validFrom: '2026-12-01T00:00:00.000Z',
        validUntil: '2026-12-20T00:00:00.000Z',
      },
      now
    ),
    'active'
  );
  assert.equal(formatPromoValidity({}), 'No validity window');
  assert.match(
    formatPromoValidity({ validFrom: '2026-12-01T10:00:00.000Z' }),
    /^Starts /
  );
  assert.equal(formatPromoUsage({ usedCount: 3, usageLimit: 100 }), '3 / 100 used');
  assert.equal(
    formatPromoUsage({ usedCount: 3, usageLimit: null }),
    '3 used · Unlimited'
  );
  assert.equal(
    promoCodeErrorMessage('PROMO_CODE_DUPLICATE'),
    'Promotion code already exists'
  );
  assert.ok(promoCodeErrorMessage('PROMO_CODE_NOT_FOUND').length > 0);
  assert.equal(
    promoCodeErrorMessage('PROMO_CODE_INVALID', 'Percentage promotions cannot exceed 100'),
    'Percentage promotions cannot exceed 100'
  );
  assert.equal(promoCodeErrorMessage(undefined, 'Fallback'), 'Fallback');
});
