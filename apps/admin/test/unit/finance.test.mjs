import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FINANCE_PAGE_SIZE,
  canCancelPayment,
  canCapturePayment,
  canCompleteRefund,
  canRefundPayment,
  canSettlePayout,
  canSyncPayment,
  expandFinanceDateFilter,
  formatFinanceDateTime,
  getPaymentReference,
  getPayoutReference,
  getRefundReference,
  ledgerAccountLabel,
  ledgerDirectionLabel,
  ledgerTypeLabel,
  majorToMinor,
  paymentMethodLabel,
  paymentPurposeLabel,
  paymentProviderLabel,
  paymentStatusLabel,
  payoutAccountStatusLabel,
  payoutProviderLabel,
  payoutStatusLabel,
  refundStatusLabel,
  refundTriggerLabel,
  refundableMinor,
  validateLedgerListQuery,
  validatePaymentListQuery,
  validatePayoutAccountListQuery,
  validatePayoutAccountOnboardingInput,
  validatePayoutCreateInput,
  validatePayoutFailInput,
  validatePayoutListQuery,
  validatePayoutMarkPaidInput,
  validateRefundCreateInput,
  validateRefundListQuery,
} from '../../lib/finance.js';

const USER_ID = 'a'.repeat(24);
const BOOKING_ID = 'b'.repeat(24);

test('finance list validators apply defaults and validate filters', () => {
  const payments = validatePaymentListQuery({});
  assert.equal(payments.valid, true);
  assert.deepEqual(payments.value, {
    sortBy: 'createdAt:desc',
    page: 1,
    limit: FINANCE_PAGE_SIZE,
  });

  const paymentFilters = validatePaymentListQuery({
    status: 'succeeded',
    provider: 'stripe',
    booking: BOOKING_ID,
    user: USER_ID,
    from: '2026-12-01',
    to: '2026-12-31',
    sortBy: 'amountMinor:desc',
  });
  assert.equal(paymentFilters.valid, true);
  assert.equal(paymentFilters.value.booking, BOOKING_ID);
  assert.equal(paymentFilters.value.user, USER_ID);
  assert.equal(paymentFilters.value.sortBy, 'amountMinor:desc');
  assert.ok(validatePaymentListQuery({ status: 'paid' }).errors.status);
  assert.ok(validatePaymentListQuery({ provider: 'paypal' }).errors.provider);
  assert.ok(validatePaymentListQuery({ user: 'nope' }).errors.user);
  assert.ok(
    validatePaymentListQuery({ from: '2026-12-31', to: '2026-12-01' }).errors.to
  );

  const ledger = validateLedgerListQuery({
    type: 'charge',
    currency: 'USD',
    direction: 'in',
    sortBy: 'amountMinor:asc',
  });
  assert.equal(ledger.valid, true);
  assert.equal(ledger.value.direction, 'in');
  assert.equal(
    validateLedgerListQuery({ type: 'promo_discount' }).valid,
    true
  );
  assert.ok(validateLedgerListQuery({ type: 'fee' }).errors.type);
  assert.ok(validateLedgerListQuery({ currency: 'EUR' }).errors.currency);

  const payouts = validatePayoutListQuery({
    status: 'paid',
    provider: 'manual',
    currency: 'ZiG',
    recipient: USER_ID,
  });
  assert.equal(payouts.valid, true);
  assert.equal(payouts.value.recipient, USER_ID);
  assert.ok(validatePayoutListQuery({ provider: 'bank' }).errors.provider);

  const accounts = validatePayoutAccountListQuery({
    status: 'active',
    provider: 'stripe_connect',
    user: USER_ID,
  });
  assert.equal(accounts.valid, true);
  assert.equal(accounts.value.user, USER_ID);
  assert.ok(validatePayoutAccountListQuery({ status: 'closed' }).errors.status);
  assert.ok(validatePayoutAccountListQuery({ provider: 'paynow' }).errors.provider);
});

test('refund list and create validators apply defaults', () => {
  const list = validateRefundListQuery({});
  assert.equal(list.valid, true);
  assert.equal(list.value.sortBy, 'createdAt:desc');
  assert.equal(validateRefundListQuery({ type: 'operator' }).value.type, 'operator');
  assert.ok(validateRefundListQuery({ type: 'goodwill' }).errors.type);

  const minimal = validateRefundCreateInput({});
  assert.equal(minimal.valid, true);
  assert.equal(minimal.value.overridePolicy, false);
  assert.equal(minimal.value.amountMinor, undefined);

  const full = validateRefundCreateInput({
    amountMinor: 1200,
    reason: '  Goodwill  ',
    overridePolicy: true,
  });
  assert.equal(full.valid, true);
  assert.deepEqual(full.value, {
    amountMinor: 1200,
    reason: 'Goodwill',
    overridePolicy: true,
  });
  assert.ok(validateRefundCreateInput({ amountMinor: 0 }).errors.amountMinor);
  assert.ok(
    validateRefundCreateInput({ reason: 'x'.repeat(501) }).errors.reason
  );
});

test('payout validation covers creation and settlement fields', () => {
  const valid = validatePayoutCreateInput({
    recipient: USER_ID,
    amountMinor: 10000,
    currency: 'USD',
    provider: 'manual',
    booking: BOOKING_ID,
    reference: 'REF-1',
    notes: 'Guide payout',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.value.amountMinor, 10000);
  assert.equal(valid.value.booking, BOOKING_ID);
  assert.equal(
    validatePayoutCreateInput({
      recipient: USER_ID,
      amountMinor: 100,
      currency: 'USD',
      provider: 'manual',
      providerAccountId: 'acct_ignored',
    }).value.providerAccountId,
    undefined
  );
  assert.equal(
    validatePayoutCreateInput({
      recipient: USER_ID,
      amountMinor: 100,
      currency: 'USD',
      provider: 'stripe_connect',
      providerAccountId: 'acct_1',
    }).value.providerAccountId,
    'acct_1'
  );

  const invalid = validatePayoutCreateInput({
    recipient: 'nope',
    amountMinor: 0,
    currency: 'EUR',
    provider: 'bank',
    booking: 'nope',
  });
  for (const field of ['recipient', 'amountMinor', 'currency', 'provider', 'booking']) {
    assert.ok(invalid.errors[field], `expected ${field} error`);
  }

  assert.equal(validatePayoutMarkPaidInput({ reference: 'REF-2' }).valid, true);
  assert.ok(
    validatePayoutMarkPaidInput({ reference: 'x'.repeat(201) }).errors.reference
  );
  assert.equal(validatePayoutFailInput({ reason: 'Bank rejected' }).valid, true);
  assert.ok(validatePayoutFailInput({ reason: 'x'.repeat(501) }).errors.reason);
  assert.equal(validatePayoutAccountOnboardingInput({ user: USER_ID }).valid, true);
  assert.equal(validatePayoutAccountOnboardingInput({ user: 'nope' }).valid, false);
});

test('finance presentation and action helpers work', () => {
  const now = Date.UTC(2026, 11, 17, 12, 0, 0);
  const future = new Date(now + 60_000).toISOString();
  const past = new Date(now - 60_000).toISOString();

  assert.equal(majorToMinor('450.25'), 45025);
  assert.equal(majorToMinor(''), null);
  assert.equal(majorToMinor('nope'), null);
  assert.equal(paymentStatusLabel('succeeded'), 'Succeeded');
  assert.equal(paymentProviderLabel('stripe'), 'Stripe');
  assert.equal(paymentMethodLabel('ecocash'), 'EcoCash');
  assert.equal(payoutStatusLabel('paid'), 'Paid');
  assert.equal(payoutProviderLabel('stripe_connect'), 'Stripe Connect');
  assert.equal(refundStatusLabel('pending'), 'Pending');
  assert.equal(refundTriggerLabel('chargeback'), 'Chargeback');
  assert.equal(ledgerTypeLabel('payout'), 'Payout');
  assert.equal(ledgerTypeLabel('promo_discount'), 'Promotion discount');
  assert.equal(ledgerTypeLabel('gift_card_issue'), 'Gift card issued');
  assert.equal(ledgerTypeLabel('gift_card_redeem'), 'Gift card redeemed');
  assert.equal(ledgerTypeLabel('gift_card_void'), 'Gift card voided');
  assert.equal(ledgerTypeLabel('gift_card_purchase'), 'Gift card purchase');
  assert.equal(ledgerTypeLabel('gift_card_reversal'), 'Gift card reversal');
  assert.equal(ledgerAccountLabel('gift_card_liability'), 'Gift card liability');
  assert.equal(paymentPurposeLabel('deposit'), 'Deposit');
  assert.equal(paymentPurposeLabel('balance'), 'Remaining balance');
  assert.equal(ledgerDirectionLabel('out'), 'Out');
  assert.equal(payoutAccountStatusLabel('active'), 'Active');
  assert.ok(formatFinanceDateTime('2026-12-17T12:00:00.000Z'));
  assert.equal(getPaymentReference({ id: 'abcdefgh1234', reference: 'PAY-1' }), 'PAY-1');
  assert.equal(getPaymentReference({ id: 'abcdefgh' }), 'ABCDEFGH');
  assert.equal(getPayoutReference({ id: 'abcdefgh' }), 'ABCDEFGH');
  assert.equal(getRefundReference({ id: 'abcdefgh' }), 'ABCDEFGH');

  assert.equal(expandFinanceDateFilter('2026-12-01', 'start'), '2026-12-01T00:00:00.000Z');
  assert.equal(expandFinanceDateFilter('2026-12-01', 'end'), '2026-12-01T23:59:59.999Z');

  const succeeded = {
    status: 'succeeded',
    provider: 'stripe',
    amountMinor: 10000,
    receivedAmountMinor: 10000,
    refundedAmountMinor: 2500,
  };
  assert.equal(refundableMinor(succeeded), 7500);
  assert.equal(canRefundPayment(succeeded), true);
  assert.equal(canSyncPayment(succeeded), true);
  assert.equal(canCancelPayment(succeeded), false);
  assert.equal(canCapturePayment({ status: 'requires_capture', provider: 'stripe' }), true);
  assert.equal(canCapturePayment({ status: 'requires_capture', provider: 'paynow' }), false);
  assert.equal(canCancelPayment({ status: 'requires_payment' }), true);
  assert.equal(canSyncPayment({ status: 'failed' }), false);

  assert.equal(canSettlePayout({ status: 'pending' }), true);
  assert.equal(canSettlePayout({ status: 'paid' }), false);
  assert.equal(canCompleteRefund({ status: 'pending', manual: true }), true);
  assert.equal(canCompleteRefund({ status: 'pending', provider: 'stripe', manual: false }), false);
  assert.equal(canCompleteRefund({ status: 'succeeded', manual: true }), false);

  assert.equal(refundableMinor({ amountMinor: 500, refundedAmountMinor: 600 }), 0);
  assert.equal(canRefundPayment({ status: 'succeeded', amountMinor: 500, receivedAmountMinor: 500, refundedAmountMinor: 500 }), false);
});

test('ledger filters accept the new gift-card purchase and reversal types', () => {
  const purchase = validateLedgerListQuery({ type: 'gift_card_purchase' });
  assert.equal(purchase.valid, true);
  assert.equal(purchase.value.type, 'gift_card_purchase');

  const reversal = validateLedgerListQuery({ type: 'gift_card_reversal' });
  assert.equal(reversal.valid, true);
  assert.equal(reversal.value.type, 'gift_card_reversal');
});
