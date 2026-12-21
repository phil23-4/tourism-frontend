import test from 'node:test';
import assert from 'node:assert/strict';

import {
  bookingFinancialErrorMessage,
  bookingPriceBreakdown,
  depositScheduleStatusLabel,
  depositScheduleSummary,
  paymentScheduleEligibility,
  validateBookingRequest,
  validatePaymentScheduleRequest,
} from '../../lib/bookings.js';

test('bookingPriceBreakdown returns the stored full price snapshot', () => {
  const breakdown = bookingPriceBreakdown({
    totalPriceMinor: 20000,
    subtotalMinor: 22000,
    promoDiscountMinor: 2000,
    giftCardCreditMinor: 5000,
    amountDueMinor: 15000,
    paidAmountMinor: 6000,
    paymentStatus: 'deposit_paid',
    paidAt: '2026-12-21T09:00:00.000Z',
  });

  assert.equal(breakdown.subtotalMinor, 22000);
  assert.equal(breakdown.promoDiscountMinor, 2000);
  assert.equal(breakdown.totalMinor, 20000);
  assert.equal(breakdown.giftCardCreditMinor, 5000);
  assert.equal(breakdown.amountDueMinor, 15000);
  assert.equal(breakdown.paidAmountMinor, 6000);
  assert.equal(breakdown.pendingBalanceMinor, 9000);
  assert.equal(breakdown.hasPromoDiscount, true);
  assert.equal(breakdown.hasGiftCardCredit, true);
  assert.equal(breakdown.paidAt, '2026-12-21T09:00:00.000Z');
  assert.equal(breakdown.fullyPaidAt, null);
});

test('bookingPriceBreakdown handles zero discounts without false flags', () => {
  const breakdown = bookingPriceBreakdown({
    totalPriceMinor: 10000,
    subtotalMinor: 10000,
    promoDiscountMinor: 0,
    giftCardCreditMinor: 0,
    amountDueMinor: 10000,
    paidAmountMinor: 0,
    paymentStatus: 'unpaid',
  });

  assert.equal(breakdown.hasPromoDiscount, false);
  assert.equal(breakdown.hasGiftCardCredit, false);
  assert.equal(breakdown.amountDueMinor, 10000);
  assert.equal(breakdown.pendingBalanceMinor, 10000);
});

test('bookingPriceBreakdown derives legacy fields conservatively', () => {
  const paid = bookingPriceBreakdown({
    totalPriceMinor: 12345,
    paymentStatus: 'paid',
    subtotalMinor: null,
    promoDiscountMinor: 0,
    giftCardCreditMinor: 0,
    amountDueMinor: null,
    paidAmountMinor: null,
  });

  assert.equal(paid.subtotalMinor, 12345);
  assert.equal(paid.amountDueMinor, 12345);
  assert.equal(paid.paidAmountMinor, 12345);
  assert.equal(paid.pendingBalanceMinor, 0);

  const unpaid = bookingPriceBreakdown({
    totalPriceMinor: 12345,
    paymentStatus: 'unpaid',
  });

  assert.equal(unpaid.paidAmountMinor, 0);
  assert.equal(unpaid.pendingBalanceMinor, 12345);

  const unknown = bookingPriceBreakdown({
    totalPriceMinor: 12345,
    paymentStatus: 'deposit_paid',
  });

  // A legacy deposit-paid booking has no stored paid amount; never guess it.
  assert.equal(unknown.paidAmountMinor, null);
  assert.equal(unknown.pendingBalanceMinor, null);
});

test('bookingPriceBreakdown derives subtotal and amount due for older rows', () => {
  const breakdown = bookingPriceBreakdown({
    totalPriceMinor: 8000,
    promoDiscountMinor: 2000,
    giftCardCreditMinor: 3000,
    paymentStatus: 'unpaid',
  });

  assert.equal(breakdown.subtotalMinor, 10000);
  assert.equal(breakdown.amountDueMinor, 5000);
  assert.equal(breakdown.paidAmountMinor, 0);
  assert.equal(breakdown.pendingBalanceMinor, 5000);
});

test('bookingPriceBreakdown tolerates missing or negative amounts', () => {
  assert.deepEqual(bookingPriceBreakdown({}).amountDueMinor, null);
  assert.equal(bookingPriceBreakdown({ totalPriceMinor: -1 }).totalMinor, null);

  const clamped = bookingPriceBreakdown({
    totalPriceMinor: 5000,
    amountDueMinor: 5000,
    paidAmountMinor: 7000,
  });

  assert.equal(clamped.pendingBalanceMinor, 0);
});

test('depositScheduleSummary derives remaining amounts, progress and next installment', () => {
  const summary = depositScheduleSummary({
    totalMinor: 15000,
    depositPercentage: 25,
    depositAmountMinor: 3750,
    depositPaidMinor: 3750,
    balanceAmountMinor: 11250,
    balancePaidMinor: 2000,
    status: 'deposit_paid',
    balanceDueAt: '2027-01-15T00:00:00.000Z',
  });

  assert.equal(summary.depositRemainingMinor, 0);
  assert.equal(summary.balanceRemainingMinor, 9250);
  assert.equal(summary.totalPaidMinor, 5750);
  assert.equal(summary.totalRemainingMinor, 9250);
  assert.equal(summary.paidPercent, 38);
  assert.deepEqual(summary.nextInstallment, {
    kind: 'balance',
    label: 'Balance',
    amountMinor: 9250,
    dueAt: '2027-01-15T00:00:00.000Z',
  });
  assert.equal(summary.statusLabel, 'Deposit paid');
});

test('depositScheduleSummary points at the deposit first while it is unpaid', () => {
  const summary = depositScheduleSummary({
    totalMinor: 10000,
    depositPercentage: 30,
    depositAmountMinor: 3000,
    depositPaidMinor: 1000,
    balanceAmountMinor: 7000,
    balancePaidMinor: 0,
    status: 'pending_deposit',
  });

  assert.deepEqual(summary.nextInstallment, {
    kind: 'deposit',
    label: 'Deposit',
    amountMinor: 2000,
    dueAt: null,
  });
  assert.equal(summary.paidPercent, 10);
});

test('depositScheduleSummary stops installments for terminal schedules', () => {
  const completed = depositScheduleSummary({
    totalMinor: 10000,
    depositPercentage: 30,
    depositAmountMinor: 3000,
    depositPaidMinor: 3000,
    balanceAmountMinor: 7000,
    balancePaidMinor: 7000,
    status: 'completed',
  });

  assert.equal(completed.nextInstallment, null);
  assert.equal(completed.paidPercent, 100);
  assert.equal(completed.statusLabel, 'Completed');

  const cancelled = depositScheduleSummary({
    totalMinor: 10000,
    depositAmountMinor: 3000,
    depositPaidMinor: 0,
    balanceAmountMinor: 7000,
    balancePaidMinor: 0,
    status: 'cancelled',
  });

  assert.equal(cancelled.nextInstallment, null);
  assert.equal(depositScheduleStatusLabel('cancelled'), 'Cancelled');
  assert.equal(depositScheduleStatusLabel(undefined), 'Payment schedule');
});

test('depositScheduleSummary tolerates an empty schedule', () => {
  const summary = depositScheduleSummary({});

  assert.equal(summary.totalMinor, null);
  assert.equal(summary.depositRemainingMinor, null);
  assert.equal(summary.totalRemainingMinor, null);
  assert.equal(summary.nextInstallment, null);
  assert.equal(summary.paidPercent, 0);
});


const TOUR_ID = '64b7a2f0f1a2b3c4d5e6f701';

test('validateBookingRequest forwards optional financial fields', () => {
  const result = validateBookingRequest({
    tour: TOUR_ID,
    departureDate: '2027-02-01',
    partySize: '2',
    promoCode: '  welcome10 ',
    giftCardCode: ' gift-1234 ',
    depositPercentage: '25',
    balanceDueAt: '2027-01-15',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    tour: TOUR_ID,
    departureDate: '2027-02-01',
    partySize: 2,
    promoCode: 'WELCOME10',
    giftCardCode: 'GIFT-1234',
    depositPercentage: 25,
    balanceDueAt: '2027-01-15T23:59:59.999Z',
  });
});

test('validateBookingRequest validates the optional financial fields', () => {
  const base = {
    tour: TOUR_ID,
    departureDate: '2027-02-01',
    partySize: 2,
  };

  assert.ok(
    validateBookingRequest({ ...base, depositPercentage: '100' }).errors
      .depositPercentage
  );
  assert.ok(
    validateBookingRequest({ ...base, depositPercentage: '2.5' }).errors
      .depositPercentage
  );
  assert.ok(
    validateBookingRequest({ ...base, balanceDueAt: '2027-01-15' }).errors
      .balanceDueAt
  );
  assert.ok(
    validateBookingRequest({
      ...base,
      depositPercentage: 25,
      balanceDueAt: '2027-02-30',
    }).errors.balanceDueAt
  );
  assert.ok(
    validateBookingRequest({ ...base, promoCode: 'x'.repeat(51) }).errors
      .promoCode
  );
  assert.ok(
    validateBookingRequest({ ...base, giftCardCode: 'x'.repeat(81) }).errors
      .giftCardCode
  );
});

test('validateBookingRequest keeps a balance due date out of the payload without a deposit', () => {
  const result = validateBookingRequest({
    tour: TOUR_ID,
    departureDate: '2027-02-01',
    partySize: 2,
    balanceDueAt: '2027-01-15',
  });

  assert.equal(result.valid, false);
  assert.equal('balanceDueAt' in result.value, false);
});

test('validatePaymentScheduleRequest validates deposit and date', () => {
  const valid = validatePaymentScheduleRequest(
    { depositPercentage: '25', balanceDueAt: '2027-01-15' },
    { departureDate: '2027-02-01' }
  );

  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value, {
    depositPercentage: 25,
    balanceDueAt: '2027-01-15T23:59:59.999Z',
  });

  assert.equal(
    validatePaymentScheduleRequest({ depositPercentage: '0' }).valid,
    false
  );
  assert.ok(
    validatePaymentScheduleRequest(
      { depositPercentage: 25, balanceDueAt: '2027-03-01' },
      { departureDate: '2027-02-01' }
    ).errors.balanceDueAt
  );
  assert.ok(
    validatePaymentScheduleRequest({ depositPercentage: 25, balanceDueAt: 'bad' })
      .errors.balanceDueAt
  );
});

test('paymentScheduleEligibility refuses terminal, paid and empty balances', () => {
  const eligible = {
    status: 'pending',
    paymentStatus: 'unpaid',
    amountDueMinor: 10000,
    paidAmountMinor: 0,
  };

  assert.equal(paymentScheduleEligibility(eligible).eligible, true);
  assert.equal(
    paymentScheduleEligibility({ ...eligible, status: 'completed' }).eligible,
    false
  );
  assert.equal(
    paymentScheduleEligibility({ ...eligible, paymentStatus: 'paid' }).eligible,
    false
  );
  assert.equal(
    paymentScheduleEligibility({ ...eligible, paidAmountMinor: 500 }).eligible,
    false
  );
  assert.equal(
    paymentScheduleEligibility({ ...eligible, amountDueMinor: 0 }).eligible,
    false
  );
});

test('bookingFinancialErrorMessage maps known codes and falls back to server copy', () => {
  assert.match(
    bookingFinancialErrorMessage('GIFT_CARD_EXPIRED'),
    /expired/
  );
  assert.equal(
    bookingFinancialErrorMessage({ errorCode: 'DEPOSIT_SCHEDULE_EXISTS' }),
    'This booking already has a payment schedule.'
  );
  assert.equal(
    bookingFinancialErrorMessage({ errorCode: 'SOMETHING_ELSE', message: 'Server copy' }),
    'Server copy'
  );
  assert.equal(
    bookingFinancialErrorMessage({}, 'Fallback copy'),
    'Fallback copy'
  );
});
