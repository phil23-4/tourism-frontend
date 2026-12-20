import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GIFT_CARD_ERROR_COPY,
  createGiftCardIdempotencyKey,
  giftCardErrorMessage,
  giftCardIneligibilityMessage,
  isBookingGiftCardEligible,
  isBookingGiftCardRedemptionResponse,
  isGiftCardShape,
  isGiftCardTransactionShape,
  isValidGiftCardIdempotencyKey,
  normalizeGiftCardCode,
  normalizeGiftCardIdempotencyKey,
  readGiftCardIdempotencyKey,
  validateGiftCardCode,
} from '../../lib/gift-card-redemption.js';

process.env.NODE_ENV = 'test';

const BOOKING_ID = '64b7a2f0f1a2b3c4d5e6f705';

const ELIGIBLE = {
  id: BOOKING_ID,
  status: 'pending',
  paymentStatus: 'unpaid',
  paidAmountMinor: 0,
  totalPriceMinor: 20000,
  amountDueMinor: 20000,
  giftCardCreditMinor: 0,
};

function response(overrides = {}) {
  return {
    status: 'success',
    booking: {
      ...ELIGIBLE,
      status: 'confirmed',
      paymentStatus: 'paid',
      amountDueMinor: 0,
      giftCardCreditMinor: 20000,
    },
    giftCard: {
      id: '64b7a2f0f1a2b3c4d5e6f711',
      code: 'GIFT-ABCD-1234',
      status: 'active',
      currency: 'USD',
      balanceMinor: 5000,
    },
    transaction: {
      id: '64b7a2f0f1a2b3c4d5e6f711',
      type: 'redeem',
      amountMinor: 20000,
      balanceAfterMinor: 5000,
      currency: 'USD',
    },
    ...overrides,
  };
}

test('validateGiftCardCode trims and enforces the API 3-80 character bounds', () => {
  assert.equal(validateGiftCardCode(undefined).valid, false);
  assert.equal(validateGiftCardCode(null).valid, false);
  assert.equal(validateGiftCardCode(123).valid, false);
  assert.equal(validateGiftCardCode('').message, 'Enter a gift card code.');
  assert.equal(validateGiftCardCode('   ').valid, false);
  assert.equal(validateGiftCardCode('ab').valid, false);
  assert.equal(validateGiftCardCode('a'.repeat(81)).valid, false);
  assert.equal(validateGiftCardCode('a'.repeat(80)).valid, true);
  assert.equal(validateGiftCardCode('a'.repeat(3)).valid, true);

  const checked = validateGiftCardCode('  GIFT-AbCd  ');
  assert.equal(checked.valid, true);
  assert.equal(checked.value, 'GIFT-AbCd');
});

test('normalizeGiftCardCode uppercases the display value', () => {
  assert.equal(normalizeGiftCardCode('  gift-abcd  '), 'GIFT-ABCD');
  assert.equal(normalizeGiftCardCode(null), '');
});

test('only pending or confirmed unpaid bookings are eligible for a gift card', () => {
  assert.equal(isBookingGiftCardEligible(ELIGIBLE), true);
  assert.equal(isBookingGiftCardEligible({ ...ELIGIBLE, status: 'confirmed' }), true);
  assert.equal(isBookingGiftCardEligible(null), false);
  assert.equal(isBookingGiftCardEligible({}), false);

  for (const status of ['completed', 'cancelled', 'no-show']) {
    assert.equal(
      isBookingGiftCardEligible({ ...ELIGIBLE, status }),
      false,
      status
    );
  }

  for (const paymentStatus of [
    'paid',
    'deposit_paid',
    'partially_refunded',
    'refunded',
  ]) {
    assert.equal(
      isBookingGiftCardEligible({ ...ELIGIBLE, paymentStatus }),
      false,
      paymentStatus
    );
  }

  for (const paymentStatus of ['unpaid', 'requires_payment', 'failed']) {
    assert.equal(isBookingGiftCardEligible({ ...ELIGIBLE, paymentStatus }), true);
  }

  assert.equal(
    isBookingGiftCardEligible({ ...ELIGIBLE, paidAmountMinor: 1 }),
    false
  );
  assert.equal(
    isBookingGiftCardEligible({ ...ELIGIBLE, amountDueMinor: 0 }),
    false
  );
  assert.equal(
    isBookingGiftCardEligible({ ...ELIGIBLE, amountDueMinor: undefined }),
    true
  );
});

test('ineligible bookings get a brief explanation instead of a form', () => {
  assert.match(
    giftCardIneligibilityMessage({ status: 'cancelled' }),
    /cancelled/
  );
  assert.match(
    giftCardIneligibilityMessage({
      status: 'confirmed',
      paymentStatus: 'paid',
    }),
    /already paid/
  );
  assert.match(
    giftCardIneligibilityMessage({
      status: 'pending',
      paymentStatus: 'unpaid',
      paidAmountMinor: 500,
    }),
    /before a payment/
  );
  assert.match(
    giftCardIneligibilityMessage({
      status: 'pending',
      paymentStatus: 'unpaid',
      amountDueMinor: 0,
    }),
    /outstanding amount/
  );
});

test('every redemption error code maps to friendly copy', () => {
  const expected = [
    'BOOKING_NOT_FOUND',
    'FORBIDDEN',
    'BOOKING_NOT_PAYABLE',
    'GIFT_CARD_BOOKING_NOT_ELIGIBLE',
    'GIFT_CARD_ACTIVE_PAYMENT',
    'BOOKING_ALREADY_PAID',
    'GIFT_CARD_BALANCE_CHANGED',
    'GIFT_CARD_NOT_FOUND',
    'GIFT_CARD_VOID',
    'GIFT_CARD_NOT_ACTIVE',
    'GIFT_CARD_EXPIRED',
    'GIFT_CARD_CURRENCY_MISMATCH',
    'GIFT_CARD_DEPLETED',
    'IDEMPOTENCY_KEY_INVALID',
    'IDEMPOTENCY_KEY_REUSED',
    'IDEMPOTENCY_IN_PROGRESS',
    'VALIDATION_ERROR',
  ];

  for (const code of expected) {
    assert.ok(GIFT_CARD_ERROR_COPY[code], `missing copy for ${code}`);
    const message = giftCardErrorMessage({ errorCode: code, message: 'raw' });
    assert.equal(message, GIFT_CARD_ERROR_COPY[code]);
    assert.ok(!message.includes('raw'));
  }

  assert.match(
    giftCardErrorMessage({ errorCode: 'GIFT_CARD_NOT_FOUND' }),
    /not recognised/
  );
  assert.match(
    giftCardErrorMessage({ errorCode: 'GIFT_CARD_CURRENCY_MISMATCH' }),
    /different currency/
  );
  assert.match(
    giftCardErrorMessage({ errorCode: 'IDEMPOTENCY_IN_PROGRESS' }),
    /still applying/
  );
});

test('unknown errors fall back to a safe message or the supplied copy', () => {
  assert.equal(
    giftCardErrorMessage({ errorCode: 'SOMETHING_ELSE', message: 'Server copy' }),
    'Server copy'
  );
  assert.equal(
    giftCardErrorMessage({ errorCode: 'SOMETHING_ELSE' }, 'Fallback copy'),
    'Fallback copy'
  );
  assert.equal(giftCardErrorMessage(null), 'We could not apply that gift card. Please try again.');
  assert.equal(
    giftCardErrorMessage({ status: 401, message: 'Unauthorized' }),
    'Please sign in again.'
  );
});

test('idempotency keys follow the API pattern and read either header casing', () => {
  assert.equal(
    createGiftCardIdempotencyKey({ randomUUID: () => 'uuid-1234-abcd' }),
    'uuid-1234-abcd'
  );

  const fallback = createGiftCardIdempotencyKey({});
  assert.match(fallback, /^[A-Za-z0-9._:-]{8,128}$/);

  assert.equal(isValidGiftCardIdempotencyKey('short'), false);
  assert.equal(isValidGiftCardIdempotencyKey('has space here'), false);
  assert.equal(isValidGiftCardIdempotencyKey('x'.repeat(129)), false);
  assert.equal(isValidGiftCardIdempotencyKey('x'.repeat(128)), true);
  assert.equal(normalizeGiftCardIdempotencyKey('  client-key-123  '), 'client-key-123');

  assert.deepEqual(
    readGiftCardIdempotencyKey({ 'Idempotency-Key': '  client-key-123  ' }),
    { present: true, valid: true, value: 'client-key-123' }
  );
  assert.deepEqual(
    readGiftCardIdempotencyKey({ 'idempotency-key': ['key-12345678'] }),
    { present: true, valid: true, value: 'key-12345678' }
  );
  assert.deepEqual(readGiftCardIdempotencyKey({}), {
    present: false,
    valid: true,
    value: '',
  });
  assert.deepEqual(readGiftCardIdempotencyKey({ 'idempotency-key': 'bad key!' }), {
    present: true,
    valid: false,
    value: '',
  });
  assert.deepEqual(
    readGiftCardIdempotencyKey({ get: () => 'header-key-123' }),
    { present: true, valid: true, value: 'header-key-123' }
  );
});

test('the BFF only accepts a complete redemption response', () => {
  assert.equal(isGiftCardShape(response().giftCard), true);
  assert.equal(isGiftCardTransactionShape(response().transaction), true);
  assert.equal(isBookingGiftCardRedemptionResponse(response(), BOOKING_ID), true);
  assert.equal(isBookingGiftCardRedemptionResponse(response(), undefined), true);

  assert.equal(isBookingGiftCardRedemptionResponse(null, BOOKING_ID), false);
  assert.equal(isBookingGiftCardRedemptionResponse([], BOOKING_ID), false);
  assert.equal(
    isBookingGiftCardRedemptionResponse(response({ status: 'error' }), BOOKING_ID),
    false
  );

  const noBooking = response();
  delete noBooking.booking;
  assert.equal(isBookingGiftCardRedemptionResponse(noBooking, BOOKING_ID), false);

  const wrongBooking = response();
  wrongBooking.booking = { ...wrongBooking.booking, id: '64b7a2f0f1a2b3c4d5e6f799' };
  assert.equal(isBookingGiftCardRedemptionResponse(wrongBooking, BOOKING_ID), false);

  const noCredit = response();
  delete noCredit.booking.giftCardCreditMinor;
  assert.equal(isBookingGiftCardRedemptionResponse(noCredit, BOOKING_ID), false);

  const negativeDue = response();
  negativeDue.booking.amountDueMinor = -1;
  assert.equal(isBookingGiftCardRedemptionResponse(negativeDue, BOOKING_ID), false);

  const noCard = response({ giftCard: null });
  assert.equal(isBookingGiftCardRedemptionResponse(noCard, BOOKING_ID), false);

  const negativeBalance = response();
  negativeBalance.giftCard.balanceMinor = -1;
  assert.equal(isBookingGiftCardRedemptionResponse(negativeBalance, BOOKING_ID), false);

  const blankCode = response();
  blankCode.giftCard.code = '  ';
  assert.equal(isGiftCardShape(blankCode.giftCard), false);

  const wrongType = response();
  wrongType.transaction.type = 'issue';
  assert.equal(isBookingGiftCardRedemptionResponse(wrongType, BOOKING_ID), false);

  const zeroAmount = response();
  zeroAmount.transaction.amountMinor = 0;
  assert.equal(isBookingGiftCardRedemptionResponse(zeroAmount, BOOKING_ID), false);

  const stringAmount = response();
  stringAmount.transaction.amountMinor = '20000';
  assert.equal(isBookingGiftCardRedemptionResponse(stringAmount, BOOKING_ID), false);

  const missingAfter = response();
  delete missingAfter.transaction.balanceAfterMinor;
  assert.equal(isGiftCardTransactionShape(missingAfter.transaction), false);
});
