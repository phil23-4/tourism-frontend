// Shared helpers for applying a gift card to an existing booking.
//
// This module is imported by both the same-origin BFF route and the booking
// detail form, so it must stay free of server-only imports. The API remains
// the authority on eligibility, balances and currency; these helpers only
// mirror the safe local checks and turn API error codes into readable copy.

export const GIFT_CARD_CODE_MIN_LENGTH = 3;
export const GIFT_CARD_CODE_MAX_LENGTH = 80;

// Mirrors the API idempotency middleware so a malformed key fails locally.
export const GIFT_CARD_IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;

// Payment states after which a gift card can no longer be applied. Kept in
// the same shape as the API's redeemForBooking guard.
export const GIFT_CARD_BLOCKED_PAYMENT_STATUSES = Object.freeze([
  'paid',
  'deposit_paid',
  'partially_refunded',
  'refunded',
]);

export const GIFT_CARD_ERROR_COPY = Object.freeze({
  BOOKING_NOT_FOUND: 'We could not find that booking.',
  FORBIDDEN: 'You do not have permission to apply a gift card to this booking.',
  BOOKING_NOT_PAYABLE:
    'Gift cards can only be applied to a pending or confirmed booking.',
  GIFT_CARD_BOOKING_NOT_ELIGIBLE:
    'Gift cards must be applied before a payment starts on this booking.',
  GIFT_CARD_ACTIVE_PAYMENT:
    'An online payment is in progress for this booking. Let it finish or cancel it before applying a gift card.',
  BOOKING_ALREADY_PAID:
    'This booking has no outstanding amount left to pay, so a gift card cannot be applied.',
  GIFT_CARD_BALANCE_CHANGED:
    'That gift card balance changed while it was being applied. Check the balance and try again.',
  GIFT_CARD_NOT_FOUND:
    'That gift card code was not recognised. Check the code and try again.',
  GIFT_CARD_VOID: 'That gift card has been cancelled and cannot be used.',
  GIFT_CARD_NOT_ACTIVE: 'That gift card is not active.',
  GIFT_CARD_EXPIRED: 'That gift card has expired.',
  GIFT_CARD_CURRENCY_MISMATCH:
    'That gift card is in a different currency from this booking.',
  GIFT_CARD_DEPLETED: 'That gift card has no balance left.',
  IDEMPOTENCY_KEY_INVALID:
    'We could not prepare that request. Please try applying the gift card again.',
  IDEMPOTENCY_KEY_REUSED:
    'That request was already used. Check the gift card code and try again.',
  IDEMPOTENCY_IN_PROGRESS:
    'We are still applying that gift card. Wait a moment and try again.',
  VALIDATION_ERROR: 'Check the gift card code and try again.',
});

const DEFAULT_GIFT_CARD_ERROR =
  'We could not apply that gift card. Please try again.';

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

export function normalizeGiftCardCode(value) {
  if (typeof value !== 'string') return '';
  return value.trim().toUpperCase();
}

export function validateGiftCardCode(value) {
  if (typeof value !== 'string') {
    return { valid: false, value: '', message: 'Enter a gift card code.' };
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return { valid: false, value: '', message: 'Enter a gift card code.' };
  }

  if (
    trimmed.length < GIFT_CARD_CODE_MIN_LENGTH ||
    trimmed.length > GIFT_CARD_CODE_MAX_LENGTH
  ) {
    return {
      valid: false,
      value: trimmed,
      message: `Gift card codes are between ${GIFT_CARD_CODE_MIN_LENGTH} and ${GIFT_CARD_CODE_MAX_LENGTH} characters.`,
    };
  }

  return { valid: true, value: trimmed, message: '' };
}

// Mirrors the API's booking checks so the form only appears when it has a
// chance of succeeding. The API still decides: active payments, deposit
// schedules and balances are not visible from the booking snapshot.
export function isBookingGiftCardEligible(booking) {
  if (!isPlainObject(booking)) return false;
  if (!['pending', 'confirmed'].includes(booking.status)) return false;
  if (GIFT_CARD_BLOCKED_PAYMENT_STATUSES.includes(booking.paymentStatus)) {
    return false;
  }
  if (Number(booking.paidAmountMinor) > 0) return false;

  if (booking.amountDueMinor !== null && booking.amountDueMinor !== undefined) {
    const due = Number(booking.amountDueMinor);
    if (Number.isFinite(due) && due <= 0) return false;
  }

  return true;
}

// A short, non-actionable explanation for the ineligible section. The API
// error copy is used for anything that can only be discovered on submission.
export function giftCardIneligibilityMessage(booking) {
  if (!isPlainObject(booking)) {
    return 'Gift cards cannot be applied to this booking right now.';
  }

  if (!['pending', 'confirmed'].includes(booking.status)) {
    if (booking.status === 'cancelled') {
      return 'This booking was cancelled, so a gift card cannot be applied.';
    }
    if (booking.status === 'no-show') {
      return 'This booking was marked as a no-show, so a gift card cannot be applied.';
    }
    if (booking.status === 'completed') {
      return 'This booking is complete, so a gift card can no longer be applied.';
    }
    return 'Gift cards can only be applied to a pending or confirmed booking.';
  }

  if (GIFT_CARD_BLOCKED_PAYMENT_STATUSES.includes(booking.paymentStatus)) {
    if (booking.paymentStatus === 'paid') {
      return 'This booking is already paid, so there is no balance for a gift card to cover.';
    }
    return 'A payment has already started on this booking, so a gift card can no longer be applied.';
  }

  if (Number(booking.paidAmountMinor) > 0) {
    return 'Gift cards can only be applied before a payment has succeeded.';
  }

  const due = Number(booking.amountDueMinor);
  if (
    booking.amountDueMinor !== null &&
    booking.amountDueMinor !== undefined &&
    Number.isFinite(due) &&
    due <= 0
  ) {
    return 'This booking has no outstanding amount for a gift card to cover.';
  }

  return 'Gift cards cannot be applied to this booking right now.';
}

export function giftCardErrorMessage(
  error,
  fallback = DEFAULT_GIFT_CARD_ERROR
) {
  const code = typeof error?.errorCode === 'string' ? error.errorCode : '';

  if (code && GIFT_CARD_ERROR_COPY[code]) return GIFT_CARD_ERROR_COPY[code];
  if (error?.status === 401) return 'Please sign in again.';

  if (typeof error?.message === 'string' && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

// `crypto.randomUUID` exists in modern browsers and Node 24. The fallback is
// only an idempotency key (never a secret) for older or restricted contexts.
export function createGiftCardIdempotencyKey(cryptoObject = globalThis.crypto) {
  if (cryptoObject && typeof cryptoObject.randomUUID === 'function') {
    return cryptoObject.randomUUID();
  }

  const random = Math.random().toString(36).slice(2, 12);
  return `giftcard-${Date.now().toString(36)}-${random}`;
}

export function normalizeGiftCardIdempotencyKey(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return GIFT_CARD_IDEMPOTENCY_KEY_PATTERN.test(trimmed) ? trimmed : '';
}

export function isValidGiftCardIdempotencyKey(value) {
  return Boolean(normalizeGiftCardIdempotencyKey(value));
}

export function readGiftCardIdempotencyKey(headers) {
  if (!headers || typeof headers !== 'object') {
    return { present: false, valid: true, value: '' };
  }

  let raw;

  if (typeof headers.get === 'function') {
    raw = headers.get('idempotency-key');
  } else {
    for (const [name, value] of Object.entries(headers)) {
      if (name.toLowerCase() !== 'idempotency-key') continue;
      raw = Array.isArray(value) ? value[0] : value;
      break;
    }
  }

  if (raw === undefined || raw === null) {
    return { present: false, valid: true, value: '' };
  }

  const value = normalizeGiftCardIdempotencyKey(raw);

  if (!value) {
    return { present: true, valid: false, value: '' };
  }

  return { present: true, valid: true, value };
}

export function isGiftCardShape(giftCard) {
  return (
    isPlainObject(giftCard) &&
    typeof giftCard.code === 'string' &&
    giftCard.code.trim().length > 0 &&
    isFiniteNumber(giftCard.balanceMinor) &&
    giftCard.balanceMinor >= 0
  );
}

export function isGiftCardTransactionShape(transaction) {
  return (
    isPlainObject(transaction) &&
    transaction.type === 'redeem' &&
    isFiniteNumber(transaction.amountMinor) &&
    transaction.amountMinor > 0 &&
    isFiniteNumber(transaction.balanceAfterMinor) &&
    transaction.balanceAfterMinor >= 0
  );
}

function bookingReference(booking) {
  if (typeof booking?.id === 'string') return booking.id;
  if (typeof booking?._id === 'string') return booking._id;
  return '';
}

// The BFF treats an unexpected payload as a 502 rather than handing the UI a
// half-shaped success. The redemption response must carry the updated booking
// (with the balance fields the UI renders), the full gift card and a redeem
// transaction.
export function isBookingGiftCardRedemptionResponse(payload, bookingId) {
  if (!isPlainObject(payload)) return false;
  if (payload.status !== undefined && payload.status !== 'success') return false;

  const { booking, giftCard, transaction } = payload;
  if (!isPlainObject(booking)) return false;

  const id = bookingReference(booking);
  if (!id) return false;
  if (bookingId && id !== bookingId) return false;

  if (!isFiniteNumber(booking.giftCardCreditMinor) || booking.giftCardCreditMinor < 0) {
    return false;
  }
  if (
    !isFiniteNumber(booking.amountDueMinor) ||
    booking.amountDueMinor < 0
  ) {
    return false;
  }

  return (
    isGiftCardShape(giftCard) && isGiftCardTransactionShape(transaction)
  );
}
