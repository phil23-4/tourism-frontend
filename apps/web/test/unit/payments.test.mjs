import test from 'node:test';
import assert from 'node:assert/strict';

import {
  amountPayableNow,
  buildCheckoutReturnUrl,
  checkoutProvidersForCurrency,
  isPaymentPending,
  isPaymentTerminal,
  isSafeProviderUrl,
  needsPhoneForMethod,
  paymentAttemptStatusLabel,
  paymentEligibility,
  paymentMethodLabel,
  paymentPurposeLabel,
  validatePaymentRequest,
} from '../../lib/payments.js';

const BOOKING_ID = '64b7a2f0f1a2b3c4d5e6f705';

test('validatePaymentRequest accepts a complete Paynow request', () => {
  const result = validatePaymentRequest({
    booking: BOOKING_ID,
    provider: 'paynow',
    method: 'paynow',
    returnUrl: 'https://example.test/account/bookings/64b7a2f0f1a2b3c4d5e6f705?checkout=return',
    amountMinor: 1,
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    booking: BOOKING_ID,
    provider: 'paynow',
    method: 'paynow',
    returnUrl: 'https://example.test/account/bookings/64b7a2f0f1a2b3c4d5e6f705?checkout=return',
  });
});

test('validatePaymentRequest defaults the provider method and rejects bad values', () => {
  const defaulted = validatePaymentRequest({
    booking: BOOKING_ID,
    provider: 'stripe',
  });
  assert.equal(defaulted.valid, true);
  assert.equal(defaulted.value.method, 'card');

  assert.equal(validatePaymentRequest({}).valid, false);
  assert.equal(
    validatePaymentRequest({ booking: BOOKING_ID, provider: 'cash' }).valid,
    false
  );
  assert.equal(
    validatePaymentRequest({
      booking: BOOKING_ID,
      provider: 'paynow',
      method: 'card',
    }).valid,
    false
  );
  assert.equal(
    validatePaymentRequest({
      booking: BOOKING_ID,
      provider: 'paynow',
      method: 'ecocash',
    }).valid,
    false
  );
  assert.equal(
    validatePaymentRequest({
      booking: BOOKING_ID,
      provider: 'paynow',
      method: 'ecocash',
      phone: '+263770000000',
    }).valid,
    true
  );
  assert.equal(
    validatePaymentRequest({
      booking: BOOKING_ID,
      provider: 'paynow',
      method: 'ecocash',
      phone: 'call me',
    }).valid,
    false
  );
  assert.equal(
    validatePaymentRequest({
      booking: BOOKING_ID,
      provider: 'paynow',
      returnUrl: 'javascript:alert(1)',
    }).valid,
    false
  );
});

test('payment helper labels cover checkout states and purposes', () => {
  assert.equal(paymentAttemptStatusLabel('requires_action'), 'Payment action needed');
  assert.equal(paymentAttemptStatusLabel('succeeded'), 'Paid');
  assert.equal(paymentAttemptStatusLabel('mystery'), 'mystery');
  assert.equal(paymentMethodLabel('ecocash'), 'EcoCash');
  assert.equal(paymentPurposeLabel('deposit'), 'Deposit');
  assert.equal(paymentPurposeLabel('balance'), 'Balance');
  assert.equal(paymentPurposeLabel('full'), 'Full payment');
  assert.equal(isPaymentPending('processing'), true);
  assert.equal(isPaymentPending('succeeded'), false);
  assert.equal(isPaymentTerminal('failed'), true);
  assert.equal(isPaymentTerminal('processing'), false);
  assert.equal(needsPhoneForMethod('paynow', 'ecocash'), true);
  assert.equal(needsPhoneForMethod('paynow', 'paynow'), false);
});

test('amountPayableNow matches full-payment and schedule installment rules', () => {
  const booking = {
    status: 'pending',
    paymentStatus: 'unpaid',
    amountDueMinor: 15000,
    paidAmountMinor: 6000,
  };

  assert.deepEqual(amountPayableNow(booking, null), {
    amountMinor: 9000,
    purpose: 'full',
    label: 'Full payment',
  });

  const depositSchedule = {
    status: 'pending_deposit',
    totalMinor: 15000,
    depositPercentage: 25,
    depositAmountMinor: 3750,
    depositPaidMinor: 0,
    balanceAmountMinor: 11250,
    balancePaidMinor: 0,
  };

  assert.deepEqual(amountPayableNow(booking, depositSchedule), {
    amountMinor: 3750,
    purpose: 'deposit',
    label: 'Deposit',
  });

  const balanceSchedule = {
    ...depositSchedule,
    status: 'deposit_paid',
    depositPaidMinor: 3750,
  };

  assert.deepEqual(amountPayableNow(booking, balanceSchedule), {
    amountMinor: 11250,
    purpose: 'balance',
    label: 'Balance',
  });

  assert.equal(
    amountPayableNow({ ...booking, amountDueMinor: 6000, paidAmountMinor: 6000 }, null),
    null
  );
  assert.deepEqual(
    amountPayableNow(booking, { ...depositSchedule, status: 'completed' }),
    {
      amountMinor: 9000,
      purpose: 'full',
      label: 'Full payment',
    }
  );
});

test('paymentEligibility refuses terminal bookings, paid states and expired holds', () => {
  const base = {
    status: 'pending',
    paymentStatus: 'unpaid',
    holdExpiresAt: '2099-01-01T00:00:00.000Z',
  };

  assert.equal(paymentEligibility(base).eligible, true);
  assert.equal(
    paymentEligibility({ ...base, status: 'cancelled' }).eligible,
    false
  );
  assert.equal(
    paymentEligibility({ ...base, paymentStatus: 'paid' }).eligible,
    false
  );
  assert.equal(
    paymentEligibility({
      ...base,
      holdExpiresAt: '2000-01-01T00:00:00.000Z',
    }).eligible,
    false
  );
});

test('checkoutProvidersForCurrency only returns redirect-completable providers', () => {
  const products = [
    { currency: 'USD', providers: ['stripe', 'paynow'] },
    { currency: 'USD', providers: ['paynow'] },
    { currency: 'ZiG', providers: ['paynow'] },
  ];

  assert.deepEqual(checkoutProvidersForCurrency(products, 'USD'), ['paynow']);
  assert.deepEqual(checkoutProvidersForCurrency(products, 'EUR'), []);
  assert.deepEqual(checkoutProvidersForCurrency(null, 'USD'), []);
  // Stripe alone cannot be completed in this checkout (no card-confirmation UI).
  assert.deepEqual(
    checkoutProvidersForCurrency(
      [{ currency: 'USD', providers: ['stripe'] }],
      'USD'
    ),
    []
  );
});

test('return URL helpers stay on safe HTTP(S) destinations', () => {
  assert.equal(
    buildCheckoutReturnUrl(
      'https://visit.example/',
      BOOKING_ID
    ),
    `https://visit.example/account/bookings/${BOOKING_ID}?checkout=return`
  );
  assert.equal(isSafeProviderUrl('https://paynow.example/pay'), true);
  assert.equal(isSafeProviderUrl('javascript:alert(1)'), false);
  assert.equal(isSafeProviderUrl('not a url'), false);
});
