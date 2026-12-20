// Server-only helpers for the public gift-card BFF routes.
//
// The public gift-card API needs no session; these routes only pass the
// one-time receipt token header and Idempotency-Key through. They never log
// either value and never cache a response.

import { apiRequest } from '@visit-zimbabwe/shared/api';
import {
  GIFT_CARD_BALANCE_NOT_FOUND_MESSAGE,
  GIFT_CARD_ERROR_MESSAGES,
  GIFT_CARD_ORDER_NOT_FOUND_MESSAGE,
  giftCardErrorMessage,
  normalizeGiftCardProducts,
} from './gift-cards.js';

export const GIFT_CARD_GENERIC_ERROR =
  'We could not complete that gift-card request right now. Please try again.';

const ERROR_CODE_STATUS = {
  GIFT_CARD_PRODUCT_NOT_FOUND: 400,
  PAYMENT_PROVIDER_NOT_CONFIGURED: 503,
  PAYMENT_CURRENCY_UNSUPPORTED: 400,
  PAYMENT_METHOD_UNSUPPORTED: 400,
  PAYMENT_PHONE_REQUIRED: 400,
  PAYMENT_PROVIDER_ERROR: 502,
  GIFT_CARD_ORDER_IDEMPOTENCY_CONFLICT: 409,
  GIFT_CARD_ORDER_CONFLICT: 409,
  IDEMPOTENCY_KEY_INVALID: 400,
  RATE_LIMITED: 429,
  GIFT_CARD_ORDER_NOT_FOUND: 404,
  GIFT_CARD_NOT_FOUND: 404,
};

export function giftCardOrderNotFoundBody() {
  return {
    ok: false,
    errorCode: 'GIFT_CARD_ORDER_NOT_FOUND',
    message: GIFT_CARD_ORDER_NOT_FOUND_MESSAGE,
  };
}

export function sendGiftCardOrderNotFound(res) {
  return res.status(404).json(giftCardOrderNotFoundBody());
}

// Map an upstream failure to a small, safe envelope. Unknown errors never
// echo upstream messages (they can contain internal/provider detail).
export function sendGiftCardError(res, error, { fallback } = {}) {
  const fallbackMessage = fallback || GIFT_CARD_GENERIC_ERROR;
  const upstreamStatus = Number.isInteger(error?.status) ? error.status : 0;
  const code = typeof error?.errorCode === 'string' ? error.errorCode : '';
  const knownCode = Object.prototype.hasOwnProperty.call(
    GIFT_CARD_ERROR_MESSAGES,
    code
  )
    ? code
    : '';

  const isRateLimited =
    upstreamStatus === 429 ||
    knownCode === 'RATE_LIMITED' ||
    error?.errorCode === 'RATE_LIMITED';
  if (isRateLimited) {
    res.setHeader('Retry-After', '30');
    return res.status(429).json({
      ok: false,
      errorCode: 'RATE_LIMITED',
      message: GIFT_CARD_ERROR_MESSAGES.RATE_LIMITED,
    });
  }

  if (knownCode === 'GIFT_CARD_NOT_FOUND') {
    return res.status(404).json({
      ok: false,
      errorCode: 'GIFT_CARD_NOT_FOUND',
      message: GIFT_CARD_BALANCE_NOT_FOUND_MESSAGE,
    });
  }

  if (knownCode === 'GIFT_CARD_ORDER_NOT_FOUND') {
    return sendGiftCardOrderNotFound(res);
  }

  if (knownCode) {
    const status = ERROR_CODE_STATUS[knownCode] || 502;
    return res.status(status).json({
      ok: false,
      errorCode: knownCode,
      message: giftCardErrorMessage(knownCode),
    });
  }

  // Unknown upstream 4xx still cannot be surfaced verbatim. Treat it as an
  // upstream failure so the traveller gets safe, retryable guidance.
  return res.status(502).json({
    ok: false,
    message: fallbackMessage,
  });
}

// The catalogue is public and needs no auth; normalise the server response so
// the browser only receives whitelisted product fields.
export async function loadGiftCardProducts() {
  const payload = await apiRequest('/v1/gift-cards/products');
  return normalizeGiftCardProducts(payload?.products);
}
