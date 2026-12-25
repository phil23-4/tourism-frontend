// Client-safe helpers for the traveller checkout flow.

import { isObjectId } from './ids.js';
import {
  bookingPriceBreakdown,
  depositScheduleSummary,
  isHoldExpired,
} from './bookings.js';
import { normalizeText } from './validation.js';

export const PAYMENT_PROVIDERS = Object.freeze(['stripe', 'paynow']);

export const PAYMENT_PROVIDER_LABELS = Object.freeze({
  stripe: 'Stripe',
  paynow: 'Paynow',
});

export const PAYMENT_METHODS = Object.freeze({
  stripe: ['card', 'other'],
  paynow: ['paynow', 'ecocash', 'onemoney', 'innbucks'],
});

export const PAYMENT_METHOD_LABELS = Object.freeze({
  card: 'Card',
  other: 'Other',
  paynow: 'Paynow web checkout',
  ecocash: 'EcoCash',
  onemoney: 'OneMoney',
  innbucks: 'InnBucks',
});

export const MOBILE_MONEY_METHODS = Object.freeze(['ecocash', 'onemoney']);

// Only a provider that returns a browser redirect and a pollable status can be
// completed by this app today. Stripe's PaymentIntent needs Stripe.js/Elements
// (and a publishable key) which this repository does not ship.
export const CHECKOUT_PROVIDERS = Object.freeze(['paynow']);

export const PAYMENT_ATTEMPT_STATUS_LABELS = Object.freeze({
  requires_payment: 'Awaiting payment',
  requires_action: 'Payment action needed',
  processing: 'Payment processing',
  requires_capture: 'Awaiting capture',
  requires_reconciliation: 'Payment needs review',
  succeeded: 'Paid',
  failed: 'Payment failed',
  cancelled: 'Payment cancelled',
  partially_refunded: 'Partially refunded',
  refunded: 'Refunded',
});

export const PAYMENT_ATTEMPT_TONES = Object.freeze({
  requires_payment: 'bg-[#fdf3e7] text-[#8a4b12]',
  requires_action: 'bg-[#fdf3e7] text-[#8a4b12]',
  processing: 'bg-[#fdf3e7] text-[#8a4b12]',
  requires_capture: 'bg-[#fdf3e7] text-[#8a4b12]',
  requires_reconciliation: 'bg-[#fdf3e7] text-[#8a4b12]',
  succeeded: 'bg-accent-soft text-accent-dark',
  failed: 'bg-[#fdf0ed] text-[#8f2d1e]',
  cancelled: 'bg-[#f3f1eb] text-ink-muted',
  partially_refunded: 'bg-[#f3f1eb] text-ink',
  refunded: 'bg-[#f3f1eb] text-ink',
});

export const PENDING_PAYMENT_STATUSES = Object.freeze([
  'requires_payment',
  'requires_action',
  'processing',
  'requires_capture',
]);

export const TERMINAL_PAYMENT_STATUSES = Object.freeze([
  'succeeded',
  'failed',
  'cancelled',
  'partially_refunded',
  'refunded',
]);

export function paymentAttemptStatusLabel(status) {
  return (
    PAYMENT_ATTEMPT_STATUS_LABELS[status] ||
    (status ? String(status) : 'Payment')
  );
}

export function isPaymentPending(status) {
  return PENDING_PAYMENT_STATUSES.includes(status);
}

export function isPaymentTerminal(status) {
  return TERMINAL_PAYMENT_STATUSES.includes(status);
}

export function paymentPurposeLabel(purpose) {
  if (purpose === 'deposit') return 'Deposit';
  if (purpose === 'balance') return 'Balance';
  return 'Full payment';
}

export function paymentMethodLabel(method) {
  return PAYMENT_METHOD_LABELS[method] || method || 'Payment';
}

export function providerLabel(provider) {
  return PAYMENT_PROVIDER_LABELS[provider] || provider || 'Payment provider';
}

export function needsPhoneForMethod(provider, method) {
  return (
    provider === 'paynow' && MOBILE_MONEY_METHODS.includes(String(method || ''))
  );
}

export function methodsForProvider(provider) {
  return Array.isArray(PAYMENT_METHODS[provider])
    ? [...PAYMENT_METHODS[provider]]
    : [];
}

export function defaultMethodForProvider(provider) {
  return provider === 'stripe' ? 'card' : 'paynow';
}

// The API has no dedicated provider-catalogue endpoint. Gift-card products do
// expose the providers configured for each currency, so use that public,
// server-authoritative list to decide which checkout providers are available.
export function checkoutProvidersForCurrency(products, currency) {
  const allowed = new Set();

  for (const product of Array.isArray(products) ? products : []) {
    if (!product || product.currency !== currency) continue;

    for (const provider of Array.isArray(product.providers)
      ? product.providers
      : []) {
      if (CHECKOUT_PROVIDERS.includes(provider)) allowed.add(provider);
    }
  }

  return PAYMENT_PROVIDERS.filter((provider) => allowed.has(provider));
}

export function validatePaymentRequest(input = {}) {
  const errors = {};
  const value = {};
  const source = input && typeof input === 'object' ? input : {};
  const booking =
    typeof source.booking === 'string' ? source.booking : '';
  const provider =
    typeof source.provider === 'string' ? source.provider : '';
  const rawMethod =
    typeof source.method === 'string' ? normalizeText(source.method) : '';
  const phone =
    typeof source.phone === 'string' ? normalizeText(source.phone) : '';
  const returnUrl =
    typeof source.returnUrl === 'string' ? source.returnUrl.trim() : '';

  if (!isObjectId(booking)) {
    errors.booking = 'Choose a valid booking';
  } else {
    value.booking = booking;
  }

  if (!PAYMENT_PROVIDERS.includes(provider)) {
    errors.provider = 'Choose a payment provider';
  } else {
    value.provider = provider;
  }

  const method = rawMethod || (PAYMENT_PROVIDERS.includes(provider) ? defaultMethodForProvider(provider) : '');

  if (!method || !PAYMENT_METHODS[provider]?.includes(method)) {
    errors.method = 'Choose a payment method';
  } else {
    value.method = method;
  }

  if (needsPhoneForMethod(provider, method)) {
    if (!phone) {
      errors.phone = 'Enter the mobile number for this payment method';
    } else if (!/^\+?[0-9]{7,15}$/.test(phone)) {
      errors.phone = 'Enter a valid mobile number';
    } else {
      value.phone = phone;
    }
  }

  if (returnUrl) {
    let parsed = null;
    try {
      parsed = new URL(returnUrl);
    } catch (error) {
      parsed = null;
    }

    if (
      !parsed ||
      !['http:', 'https:'].includes(parsed.protocol) ||
      parsed.href.length > 500
    ) {
      errors.returnUrl = 'Choose a valid return address';
    } else {
      value.returnUrl = returnUrl;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

// Mirrors the API's next-installment rule. Returns null when there is nothing
// payable; otherwise the amount/purpose the next payment will actually charge.
export function amountPayableNow(booking, schedule = null) {
  if (!booking) return null;

  if (
    schedule &&
    ['pending_deposit', 'deposit_paid'].includes(schedule.status)
  ) {
    const summary = depositScheduleSummary(schedule);

    if (summary.nextInstallment) {
      return {
        amountMinor: summary.nextInstallment.amountMinor,
        purpose:
          summary.nextInstallment.kind === 'deposit' ? 'deposit' : 'balance',
        label:
          summary.nextInstallment.kind === 'deposit'
            ? 'Deposit'
            : 'Balance',
      };
    }

    return null;
  }

  const breakdown = bookingPriceBreakdown(booking);

  if (
    breakdown.amountDueMinor === null ||
    breakdown.paidAmountMinor === null
  ) {
    return null;
  }

  const due = breakdown.amountDueMinor - breakdown.paidAmountMinor;

  if (due < 1) return null;

  return { amountMinor: due, purpose: 'full', label: 'Full payment' };
}

export function paymentEligibility(booking) {
  if (!booking) return { eligible: false, message: '' };

  if (!['pending', 'confirmed'].includes(booking.status)) {
    return {
      eligible: false,
      message: 'This booking can no longer be paid online.',
    };
  }

  if (
    ['paid', 'partially_refunded', 'refunded'].includes(
      booking.paymentStatus
    )
  ) {
    return {
      eligible: false,
      message: 'This booking is already paid.',
    };
  }

  if (isHoldExpired(booking)) {
    return {
      eligible: false,
      message:
        'The hold on this booking has expired. Please contact the team if you still want to travel.',
    };
  }

  return { eligible: true, message: '' };
}

// Only allow provider-return URLs to navigate to HTTP(S) destinations.
export function isSafeProviderUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol);
  } catch (error) {
    return false;
  }
}

export function buildCheckoutReturnUrl(origin, bookingId) {
  const base = String(origin || '').replace(/\/+$/, '');
  return `${base}/account/bookings/${encodeURIComponent(bookingId)}?checkout=return`;
}
