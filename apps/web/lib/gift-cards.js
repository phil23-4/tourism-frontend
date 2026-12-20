// Traveller-facing gift-card helpers, shared by the public pages, their
// client components and the same-origin BFF routes.
//
// This module is deliberately pure/client-safe: no Node imports and no
// top-level access to browser globals. Storage helpers accept an injected
// Storage so they can be unit tested in Node.
//
// The public API is the source of truth for amounts, currencies and available
// providers. Nothing here derives a price from a product id.

import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import { isValidEmail } from './validation.js';

export { formatMinorAmount };

export const GIFT_CARD_PROVIDERS = Object.freeze(['stripe', 'paynow']);

export const GIFT_CARD_PROVIDER_LABELS = Object.freeze({
  stripe: 'Stripe',
  paynow: 'Paynow',
});

// Mirrors the API's providers.methods + defaultMethod(). Stripe defaults to
// card; Paynow defaults to the hosted paynow method.
export const GIFT_CARD_METHODS = Object.freeze({
  stripe: Object.freeze([
    Object.freeze({ value: 'card', label: 'Card' }),
    Object.freeze({ value: 'other', label: 'Other payment method' }),
  ]),
  paynow: Object.freeze([
    Object.freeze({ value: 'paynow', label: 'Paynow' }),
    Object.freeze({ value: 'ecocash', label: 'EcoCash' }),
    Object.freeze({ value: 'onemoney', label: 'OneMoney' }),
    Object.freeze({ value: 'innbucks', label: 'InnBucks' }),
  ]),
});

export const GIFT_CARD_METHOD_LABELS = Object.freeze(
  Object.fromEntries(
    Object.values(GIFT_CARD_METHODS).flatMap((methods) =>
      methods.map((method) => [method.value, method.label])
    )
  )
);

export const GIFT_CARD_DEFAULT_METHODS = Object.freeze({
  stripe: 'card',
  paynow: 'paynow',
});

// Matches providers.isMobileMoneyMethod(): Paynow's EcoCash and OneMoney
// transactions need a subscriber phone. InnBucks and the hosted Paynow method
// do not (the API's validator only enforces it for these two methods).
export const GIFT_CARD_MOBILE_MONEY_METHODS = Object.freeze([
  'ecocash',
  'onemoney',
]);

export const GIFT_CARD_LIMITS = Object.freeze({
  productIdMax: 50,
  phoneMax: 40,
  nameMax: 200,
  emailMax: 254,
  codeMin: 4,
  codeMax: 80,
  receiptTokenMax: 256,
});

export const GIFT_CARD_ORDER_STATUSES = Object.freeze([
  'pending_payment',
  'paid',
  'fulfilled',
  'failed',
  'cancelled',
  'expired',
  'reversed',
]);

export const GIFT_CARD_ORDER_STATUS_META = Object.freeze({
  pending_payment: Object.freeze({
    label: 'Awaiting payment',
    tone: 'amber',
  }),
  paid: Object.freeze({ label: 'Payment received', tone: 'sky' }),
  fulfilled: Object.freeze({ label: 'Gift card ready', tone: 'emerald' }),
  failed: Object.freeze({ label: 'Payment failed', tone: 'red' }),
  cancelled: Object.freeze({ label: 'Cancelled', tone: 'slate' }),
  expired: Object.freeze({ label: 'Expired', tone: 'slate' }),
  reversed: Object.freeze({ label: 'Reversed', tone: 'red' }),
});

export const GIFT_CARD_ORDER_STATUS_COPY = Object.freeze({
  pending_payment:
    'We are waiting for the payment provider to confirm your payment. Keep this page open and we will check again automatically.',
  paid: 'Payment received — preparing your card',
  fulfilled: 'Your gift card is ready.',
  failed:
    'The payment did not go through and no gift card was issued for this order. You can start a new order or contact support.',
  cancelled: 'This order was cancelled and no gift card was issued.',
  expired: 'This order expired before payment was completed.',
  reversed:
    'This order was reversed. The gift card can no longer be used for new purchases.',
});

export const GIFT_CARD_CARD_STATUS_LABELS = Object.freeze({
  active: 'Active',
  depleted: 'Used up',
  void: 'Void',
  expired: 'Expired',
});

export const GIFT_CARD_BALANCE_NOT_FOUND_MESSAGE =
  "We couldn't find a gift card with those details. Check the code and email address and try again.";

export const GIFT_CARD_ORDER_NOT_FOUND_MESSAGE =
  "We couldn't find this order in this browser. It may have expired, or it was started on a different device.";

export const GIFT_CARD_ORDER_MISSING_TITLE =
  "We couldn't find this order in this browser";

// Safe, user-facing copy for every error code the API can return. Upstream
// messages are never rendered verbatim.
export const GIFT_CARD_ERROR_MESSAGES = Object.freeze({
  GIFT_CARD_PRODUCT_NOT_FOUND:
    'That gift-card option is no longer available. Reload the page and choose another amount.',
  PAYMENT_PROVIDER_NOT_CONFIGURED:
    'That payment provider is temporarily unavailable. Please choose another provider.',
  PAYMENT_CURRENCY_UNSUPPORTED:
    'That payment provider does not support this currency. Please choose another provider.',
  PAYMENT_METHOD_UNSUPPORTED:
    'That payment method is not available for this provider. Please choose another method.',
  PAYMENT_PHONE_REQUIRED:
    'Enter the mobile-money phone number to continue.',
  PAYMENT_PROVIDER_ERROR:
    'We could not start the payment with the provider, so no gift card was issued. Please try again or choose another payment method.',
  GIFT_CARD_ORDER_IDEMPOTENCY_CONFLICT:
    'Those order details do not match an earlier attempt. Submit the form again to start a new order.',
  GIFT_CARD_ORDER_CONFLICT:
    'We could not create your gift-card order just now. Please try again.',
  IDEMPOTENCY_KEY_INVALID:
    'We could not safely retry that order request. Please submit the form again.',
  GIFT_CARD_ORDER_NOT_FOUND: GIFT_CARD_ORDER_NOT_FOUND_MESSAGE,
  GIFT_CARD_NOT_FOUND: GIFT_CARD_BALANCE_NOT_FOUND_MESSAGE,
  RATE_LIMITED: 'Too many attempts. Please wait a moment and try again.',
});

export const GIFT_CARD_RECEIPT_STORAGE_KEY = 'vz.gift-cards.receipts';
export const GIFT_CARD_RECENT_ORDER_STORAGE_KEY = 'vz.gift-cards.recent-order';
export const GIFT_CARD_CHECKOUT_STORAGE_KEY = 'vz.gift-cards.checkout-details';
export const GIFT_CARD_RECEIPT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const GIFT_CARD_RECENT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const GIFT_CARD_POLL_MS = 4500;

const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;
const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

function plainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value
    : {};
}

export function giftCardProviderLabel(provider) {
  return GIFT_CARD_PROVIDER_LABELS[provider] || 'Payment provider';
}

export function giftCardMethodLabel(method) {
  return GIFT_CARD_METHOD_LABELS[method] || 'Payment method';
}

export function giftCardMethodsFor(provider) {
  return GIFT_CARD_METHODS[provider] || [];
}

export function defaultGiftCardMethod(provider) {
  return GIFT_CARD_DEFAULT_METHODS[provider] || '';
}

export function isGiftCardMobileMoneyMethod(provider, method) {
  return (
    provider === 'paynow' &&
    GIFT_CARD_MOBILE_MONEY_METHODS.includes(method)
  );
}

export const requiresGiftCardPhone = isGiftCardMobileMoneyMethod;

export function giftCardOrderStatusMeta(status) {
  return (
    GIFT_CARD_ORDER_STATUS_META[status] || {
      label: 'Status unavailable',
      tone: 'slate',
    }
  );
}

export function giftCardOrderStatusLabel(status) {
  return giftCardOrderStatusMeta(status).label;
}

export function giftCardOrderStatusCopy(status) {
  return (
    GIFT_CARD_ORDER_STATUS_COPY[status] ||
    'We could not read the latest status for this order. Use “Check status” to try again.'
  );
}

export function isGiftCardOrderTerminalStatus(status) {
  return ['fulfilled', 'failed', 'cancelled', 'expired', 'reversed'].includes(
    status
  );
}

// Poll while the provider has not yet reached a terminal state. "paid" is not
// terminal: fulfilment (issuing the card) can still be in progress.
export function shouldPollGiftCardOrder(status) {
  return status === 'pending_payment' || status === 'paid';
}

export function giftCardCardStatusLabel(status) {
  return GIFT_CARD_CARD_STATUS_LABELS[status] || 'Gift card';
}

export function isValidGiftCardOrderId(value) {
  return (
    typeof value === 'string' && OBJECT_ID_PATTERN.test(value.trim())
  );
}

export function normalizeGiftCardOrderId(value) {
  return typeof value === 'string' && isValidGiftCardOrderId(value)
    ? value.trim()
    : '';
}

// The API only returns products whose currency has at least one configured
// provider. Keep the server's exact amountMinor, currency, label and provider
// order; drop malformed entries and unknown provider ids.
export function normalizeGiftCardProducts(input) {
  if (!Array.isArray(input)) return [];

  const products = [];
  const seen = new Set();

  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;

    const id = typeof raw.id === 'string' ? raw.id.trim() : '';
    if (
      !id ||
      id.length > GIFT_CARD_LIMITS.productIdMax ||
      seen.has(id)
    ) {
      continue;
    }

    const amountMinor = raw.amountMinor;
    if (
      typeof amountMinor !== 'number' ||
      !Number.isInteger(amountMinor) ||
      amountMinor < 1
    ) {
      continue;
    }

    const currency =
      typeof raw.currency === 'string' ? raw.currency.trim() : '';
    if (!currency) continue;

    const providers = Array.from(
      new Set(
        (Array.isArray(raw.providers) ? raw.providers : []).filter((provider) =>
          GIFT_CARD_PROVIDERS.includes(provider)
        )
      )
    );
    if (providers.length === 0) continue;

    const label =
      typeof raw.label === 'string' && raw.label.trim()
        ? raw.label.trim()
        : formatMinorAmount(amountMinor, currency) || `${currency} gift card`;

    seen.add(id);
    products.push({ id, amountMinor, currency, label, providers });
  }

  return products;
}

export const filterGiftCardProducts = normalizeGiftCardProducts;

function trimString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Whitelist + normalise the order payload. amount/currency (and any other
// extra field a caller tries to inject) are never part of the returned value.
export function validateGiftCardOrderInput(input = {}) {
  const source = plainObject(input);
  const errors = {};

  const productId = trimString(source.productId);
  if (!productId) {
    errors.productId = 'Choose a gift-card amount.';
  } else if (productId.length > GIFT_CARD_LIMITS.productIdMax) {
    errors.productId = 'That gift-card option is not valid.';
  }

  const provider = trimString(source.provider).toLowerCase();
  const providerValid = GIFT_CARD_PROVIDERS.includes(provider);
  if (!providerValid) {
    errors.provider = 'Choose an available payment provider.';
  }

  const method = trimString(source.method).toLowerCase();
  if (
    method &&
    providerValid &&
    !giftCardMethodsFor(provider).some((entry) => entry.value === method)
  ) {
    errors.method = 'Choose an available payment method for this provider.';
  }

  const phone = trimString(source.phone);
  if (phone.length > GIFT_CARD_LIMITS.phoneMax) {
    errors.phone =
      'Phone number must be 40 characters or fewer.';
  } else if (
    providerValid &&
    !errors.method &&
    isGiftCardMobileMoneyMethod(provider, method || defaultGiftCardMethod(provider)) &&
    !phone
  ) {
    errors.phone = 'Enter the mobile-money phone number.';
  }

  const purchaserName = trimString(source.purchaserName);
  if (!purchaserName) {
    errors.purchaserName = 'Enter the purchaser name.';
  } else if (purchaserName.length > GIFT_CARD_LIMITS.nameMax) {
    errors.purchaserName = 'Name must be 200 characters or fewer.';
  }

  const purchaserEmail = trimString(source.purchaserEmail).toLowerCase();
  if (!purchaserEmail) {
    errors.purchaserEmail = 'Enter the purchaser email address.';
  } else if (
    purchaserEmail.length > GIFT_CARD_LIMITS.emailMax ||
    !isValidEmail(purchaserEmail)
  ) {
    errors.purchaserEmail = 'Enter a valid email address.';
  }

  const recipientName = trimString(source.recipientName);
  if (recipientName.length > GIFT_CARD_LIMITS.nameMax) {
    errors.recipientName = 'Recipient name must be 200 characters or fewer.';
  }

  const recipientEmail = trimString(source.recipientEmail).toLowerCase();
  if (
    recipientEmail &&
    (recipientEmail.length > GIFT_CARD_LIMITS.emailMax ||
      !isValidEmail(recipientEmail))
  ) {
    errors.recipientEmail = 'Enter a valid recipient email address.';
  }

  const value = {
    productId,
    provider,
    purchaserName,
    purchaserEmail,
  };
  if (method) value.method = method;
  if (phone) value.phone = phone;
  if (recipientName) value.recipientName = recipientName;
  if (recipientEmail) value.recipientEmail = recipientEmail;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateGiftCardBalanceInput(input = {}) {
  const source = plainObject(input);
  const errors = {};

  const code = trimString(source.code).toUpperCase();
  if (!code) {
    errors.code = 'Enter the gift-card code.';
  } else if (
    code.length < GIFT_CARD_LIMITS.codeMin ||
    code.length > GIFT_CARD_LIMITS.codeMax
  ) {
    errors.code = 'Enter the full gift-card code.';
  }

  const email = trimString(source.email).toLowerCase();
  if (!email) {
    errors.email = 'Enter the purchaser or recipient email address.';
  } else if (
    email.length > GIFT_CARD_LIMITS.emailMax ||
    !isValidEmail(email)
  ) {
    errors.email = 'Enter a valid email address.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { code, email },
  };
}

// Header parsing for the receipt token. Only the request header is ever
// consulted; tokens must never arrive in the URL or query string.
export function parseGiftCardReceiptTokenHeader(value) {
  if (Array.isArray(value)) {
    if (value.length !== 1) {
      return { present: true, token: null, valid: false };
    }
    return parseGiftCardReceiptTokenHeader(value[0]);
  }

  if (value === undefined || value === null) {
    return { present: false, token: null, valid: true };
  }

  if (typeof value !== 'string') {
    return { present: true, token: null, valid: false };
  }

  const token = value.trim();
  if (
    !token ||
    token.length > GIFT_CARD_LIMITS.receiptTokenMax ||
    CONTROL_CHARACTERS.test(token)
  ) {
    return { present: true, token: null, valid: false };
  }

  return { present: true, token, valid: true };
}

export function parseGiftCardIdempotencyKey(value) {
  if (Array.isArray(value)) {
    return { present: true, key: null, valid: false };
  }
  if (value === undefined || value === null) {
    return { present: false, key: null, valid: true };
  }
  if (typeof value !== 'string') {
    return { present: true, key: null, valid: false };
  }

  const key = value.trim();
  if (!key) return { present: false, key: null, valid: true };
  if (!IDEMPOTENCY_KEY_PATTERN.test(key)) {
    return { present: true, key: null, valid: false };
  }

  return { present: true, key, valid: true };
}

// A per-submit key retained across retryable failures. crypto.randomUUID is
// available in modern browsers; the getRandomValues / timestamp fallback keeps
// the helper usable without it.
export function createGiftCardIdempotencyKey() {
  try {
    if (typeof globalThis.crypto?.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
  } catch (error) {
    // Fall through to the manual generator.
  }

  let random = '';
  try {
    if (typeof globalThis.crypto?.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      globalThis.crypto.getRandomValues(bytes);
      random = Array.from(bytes, (byte) =>
        byte.toString(16).padStart(2, '0')
      ).join('');
    }
  } catch (error) {
    random = '';
  }

  if (!random) {
    random = `${Math.random().toString(36).slice(2, 12)}`;
  }

  return `gc-${Date.now().toString(36)}-${random}`.slice(0, 128);
}

// Only http(s) checkout URLs may leave the site. Never assign javascript:
// or data: URLs from a provider response.
export function getGiftCardRedirectUrl(checkout) {
  const raw =
    checkout && typeof checkout.redirectUrl === 'string'
      ? checkout.redirectUrl.trim()
      : '';
  if (!raw) return null;

  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.toString();
  } catch (error) {
    return null;
  }
}

export function getGiftCardCheckoutMode(checkout) {
  if (getGiftCardRedirectUrl(checkout)) return 'redirect';
  if (
    checkout &&
    (trimString(checkout.instructions) ||
      trimString(checkout.authorizationCode))
  ) {
    return 'instructions';
  }
  if (checkout && trimString(checkout.clientSecret)) return 'client_secret';
  return 'none';
}

export function giftCardErrorMessage(
  errorCode,
  fallback = 'Something went wrong. Please try again.'
) {
  if (
    typeof errorCode === 'string' &&
    Object.prototype.hasOwnProperty.call(GIFT_CARD_ERROR_MESSAGES, errorCode)
  ) {
    return GIFT_CARD_ERROR_MESSAGES[errorCode];
  }
  return fallback;
}

export function giftCardClientErrorMessage(error, fallback) {
  const safeFallback =
    fallback || 'Something went wrong. Please try again.';
  if (!error) return safeFallback;

  const code = typeof error.errorCode === 'string' ? error.errorCode : '';
  if (code && GIFT_CARD_ERROR_MESSAGES[code]) {
    return GIFT_CARD_ERROR_MESSAGES[code];
  }

  const status = Number(error.status) || 0;
  if (status === 429) return GIFT_CARD_ERROR_MESSAGES.RATE_LIMITED;
  if (status === 0) {
    return 'We could not reach the server. Check your connection and try again.';
  }
  if (status >= 500) return safeFallback;

  return typeof error.message === 'string' && error.message
    ? error.message
    : safeFallback;
}

// Retryable means the request may have reached the API but we have no
// definitive answer. The caller must reuse the same Idempotency-Key.
export function isRetryableGiftCardOrderError(error) {
  const status = Number(error?.status) || 0;
  const code = typeof error?.errorCode === 'string' ? error.errorCode : '';

  if (status === 0 || status === 429 || status >= 500) return true;
  return code === 'RATE_LIMITED' || code === 'IDEMPOTENCY_IN_PROGRESS';
}

export function giftCardDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

const GIFT_CARD_DATETIME_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
});

const GIFT_CARD_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatGiftCardDate(value) {
  const date = giftCardDate(value);
  if (!date) return '';
  return `${GIFT_CARD_DATETIME_FORMATTER.format(date)} UTC`;
}

export function formatGiftCardExpiry(value) {
  const date = giftCardDate(value);
  if (!date) return '';
  return `${GIFT_CARD_DATE_FORMATTER.format(date)} UTC`;
}

// --- Browser storage -------------------------------------------------------
// Receipt tokens live in localStorage, keyed by order id (never in a URL).
// Non-secret checkout display details live in sessionStorage. Recent-order
// metadata is non-secret and only used to link back after an external redirect.

export function getGiftCardStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage || null;
  } catch (error) {
    return null;
  }
}

export function getGiftCardSessionStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage || null;
  } catch (error) {
    return null;
  }
}

function readJsonStore(storage, key) {
  if (!storage) return {};
  let parsed;
  try {
    parsed = JSON.parse(storage.getItem(key) || '{}');
  } catch (error) {
    return {};
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  return parsed;
}

function writeJsonStore(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

function readReceiptStore(storage, now) {
  const parsed = readJsonStore(storage, GIFT_CARD_RECEIPT_STORAGE_KEY);
  const store = {};

  for (const [orderId, entry] of Object.entries(parsed)) {
    if (!isValidGiftCardOrderId(orderId)) continue;
    if (!entry || typeof entry !== 'object') continue;

    const token = typeof entry.token === 'string' ? entry.token.trim() : '';
    const expiresAt = Number(entry.expiresAt);
    if (
      !token ||
      token.length > GIFT_CARD_LIMITS.receiptTokenMax ||
      CONTROL_CHARACTERS.test(token)
    ) {
      continue;
    }
    if (!Number.isFinite(expiresAt) || expiresAt <= now) continue;

    store[normalizeGiftCardOrderId(orderId)] = { token, expiresAt };
  }

  return store;
}

export function saveGiftCardReceiptToken(
  storage,
  orderId,
  grant = {},
  now = Date.now()
) {
  if (!storage || !isValidGiftCardOrderId(orderId)) return false;

  const token = trimString(grant?.token);
  if (
    !token ||
    token.length > GIFT_CARD_LIMITS.receiptTokenMax ||
    CONTROL_CHARACTERS.test(token)
  ) {
    return false;
  }

  // Trust the API expiry when present, but never keep a receipt longer than
  // the 30-day validity window.
  const supplied = Date.parse(
    String(grant?.expiresAt || grant?.receiptTokenExpiresAt || '')
  );
  let expiresAt = Number.isFinite(supplied)
    ? supplied
    : now + GIFT_CARD_RECEIPT_TTL_MS;
  expiresAt = Math.min(expiresAt, now + GIFT_CARD_RECEIPT_TTL_MS);
  if (!(expiresAt > now)) return false;

  const store = readReceiptStore(storage, now);
  store[normalizeGiftCardOrderId(orderId)] = { token, expiresAt };
  return writeJsonStore(storage, GIFT_CARD_RECEIPT_STORAGE_KEY, store);
}

export function readGiftCardReceipt(storage, orderId, now = Date.now()) {
  if (!storage || !isValidGiftCardOrderId(orderId)) return null;
  const store = readReceiptStore(storage, now);
  return store[normalizeGiftCardOrderId(orderId)] || null;
}

export function readGiftCardReceiptToken(storage, orderId, now = Date.now()) {
  return readGiftCardReceipt(storage, orderId, now)?.token || null;
}

export function forgetGiftCardReceiptToken(storage, orderId, now = Date.now()) {
  if (!storage || !isValidGiftCardOrderId(orderId)) return false;

  const store = readReceiptStore(storage, now);
  const normalized = normalizeGiftCardOrderId(orderId);
  if (!Object.prototype.hasOwnProperty.call(store, normalized)) return false;

  delete store[normalized];
  return writeJsonStore(storage, GIFT_CARD_RECEIPT_STORAGE_KEY, store);
}

export function saveGiftCardRecentOrder(storage, orderId, now = Date.now()) {
  if (!storage || !isValidGiftCardOrderId(orderId)) return false;
  return writeJsonStore(storage, GIFT_CARD_RECENT_ORDER_STORAGE_KEY, {
    orderId: normalizeGiftCardOrderId(orderId),
    savedAt: now,
  });
}

export function readGiftCardRecentOrder(storage, now = Date.now()) {
  if (!storage) return null;

  const parsed = readJsonStore(storage, GIFT_CARD_RECENT_ORDER_STORAGE_KEY);
  const orderId = normalizeGiftCardOrderId(parsed.orderId);
  const savedAt = Number(parsed.savedAt);

  if (!orderId || !Number.isFinite(savedAt)) return null;
  if (savedAt > now || now - savedAt > GIFT_CARD_RECENT_TTL_MS) return null;

  return { orderId, savedAt };
}

export function forgetGiftCardRecentOrder(storage) {
  if (!storage) return false;
  try {
    storage.removeItem(GIFT_CARD_RECENT_ORDER_STORAGE_KEY);
    return true;
  } catch (error) {
    return false;
  }
}

function readCheckoutStore(storage, now) {
  const parsed = readJsonStore(storage, GIFT_CARD_CHECKOUT_STORAGE_KEY);
  const store = {};

  for (const [orderId, entry] of Object.entries(parsed)) {
    if (!isValidGiftCardOrderId(orderId)) continue;
    if (!entry || typeof entry !== 'object') continue;

    const savedAt = Number(entry.savedAt);
    if (!Number.isFinite(savedAt) || now - savedAt > GIFT_CARD_RECEIPT_TTL_MS) {
      continue;
    }

    const details = {
      instructions:
        typeof entry.instructions === 'string' ? entry.instructions : '',
      authorizationCode:
        typeof entry.authorizationCode === 'string'
          ? entry.authorizationCode
          : '',
      authorizationExpires:
        typeof entry.authorizationExpires === 'string'
          ? entry.authorizationExpires
          : '',
      savedAt,
    };
    if (
      !details.instructions &&
      !details.authorizationCode &&
      !details.authorizationExpires
    ) {
      continue;
    }

    store[normalizeGiftCardOrderId(orderId)] = details;
  }

  return store;
}

// Only non-secret, display-only checkout fields are persisted. clientSecret
// and pollUrl are deliberately dropped.
export function saveGiftCardCheckoutDetails(
  storage,
  orderId,
  checkout = {},
  now = Date.now()
) {
  if (!storage || !isValidGiftCardOrderId(orderId)) return false;

  const details = {
    instructions: trimString(checkout?.instructions).slice(0, 1000),
    authorizationCode: trimString(checkout?.authorizationCode).slice(0, 200),
    authorizationExpires: trimString(
      String(checkout?.authorizationExpires || '')
    ).slice(0, 100),
    savedAt: now,
  };
  if (
    !details.instructions &&
    !details.authorizationCode &&
    !details.authorizationExpires
  ) {
    return false;
  }

  const store = readCheckoutStore(storage, now);
  store[normalizeGiftCardOrderId(orderId)] = details;
  return writeJsonStore(storage, GIFT_CARD_CHECKOUT_STORAGE_KEY, store);
}

export function readGiftCardCheckoutDetails(
  storage,
  orderId,
  now = Date.now()
) {
  if (!storage || !isValidGiftCardOrderId(orderId)) return null;
  const store = readCheckoutStore(storage, now);
  return store[normalizeGiftCardOrderId(orderId)] || null;
}

export function forgetGiftCardCheckoutDetails(
  storage,
  orderId,
  now = Date.now()
) {
  if (!storage || !isValidGiftCardOrderId(orderId)) return false;

  const store = readCheckoutStore(storage, now);
  const normalized = normalizeGiftCardOrderId(orderId);
  if (!Object.prototype.hasOwnProperty.call(store, normalized)) return false;

  delete store[normalized];
  return writeJsonStore(storage, GIFT_CARD_CHECKOUT_STORAGE_KEY, store);
}
