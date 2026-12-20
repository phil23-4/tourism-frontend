import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GIFT_CARD_BALANCE_NOT_FOUND_MESSAGE,
  GIFT_CARD_ORDER_NOT_FOUND_MESSAGE,
  GIFT_CARD_ORDER_STATUSES,
  GIFT_CARD_POLL_MS,
  GIFT_CARD_RECEIPT_TTL_MS,
  createGiftCardIdempotencyKey,
  defaultGiftCardMethod,
  filterGiftCardProducts,
  forgetGiftCardCheckoutDetails,
  forgetGiftCardRecentOrder,
  forgetGiftCardReceiptToken,
  formatGiftCardDate,
  formatGiftCardExpiry,
  getGiftCardCheckoutMode,
  getGiftCardRedirectUrl,
  giftCardErrorMessage,
  giftCardMethodLabel,
  giftCardOrderStatusLabel,
  giftCardOrderStatusMeta,
  giftCardProviderLabel,
  isGiftCardMobileMoneyMethod,
  isGiftCardOrderTerminalStatus,
  isRetryableGiftCardOrderError,
  isValidGiftCardOrderId,
  normalizeGiftCardProducts,
  parseGiftCardIdempotencyKey,
  parseGiftCardReceiptTokenHeader,
  readGiftCardCheckoutDetails,
  readGiftCardRecentOrder,
  readGiftCardReceiptToken,
  saveGiftCardCheckoutDetails,
  saveGiftCardRecentOrder,
  saveGiftCardReceiptToken,
  shouldPollGiftCardOrder,
  validateGiftCardBalanceInput,
  validateGiftCardOrderInput,
} from '../../lib/gift-cards.js';
import { buildSitemap } from '../../lib/seo.js';

const ORDER_ID = '64b7a2f0f1a2b3c4d5e6f711';
const OTHER_ORDER_ID = '64b7a2f0f1a2b3c4d5e6f712';
const NOW = 1_800_000_000_000;
const DAY_MS = 24 * 60 * 60 * 1000;

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    entries: () => [...data.entries()],
  };
}

const VALID_ORDER = {
  productId: 'usd-25',
  provider: 'stripe',
  purchaserName: 'Tendai Moyo',
  purchaserEmail: 'tendai@example.com',
};

test('normalizeGiftCardProducts keeps server amounts and provider lists only', () => {
  const products = normalizeGiftCardProducts([
    {
      id: 'usd-25',
      amountMinor: 2600,
      currency: 'USD',
      label: 'USD 26',
      providers: ['stripe', 'paynow', 'not-a-provider'],
    },
    {
      id: 'usd-50',
      amountMinor: 5000,
      currency: 'USD',
      label: 'USD 50',
      providers: [],
    },
    {
      id: 'zig-250',
      amountMinor: 25000,
      currency: 'ZiG',
      label: 'ZiG 250',
      providers: ['paynow'],
    },
    {
      id: 'usd-25',
      amountMinor: 9999,
      currency: 'USD',
      label: 'Duplicate',
      providers: ['stripe'],
    },
    { id: '', amountMinor: 1000, currency: 'USD', providers: ['stripe'] },
    {
      id: 'fractional',
      amountMinor: 10.5,
      currency: 'USD',
      providers: ['stripe'],
    },
    { id: 'zero', amountMinor: 0, currency: 'USD', providers: ['stripe'] },
    {
      id: 'server-only',
      amountMinor: 123456,
      currency: 'USD',
      label: 'Server label',
      providers: ['stripe'],
    },
  ]);

  assert.deepEqual(
    products.map((product) => product.id),
    ['usd-25', 'zig-250', 'server-only']
  );
  // The server amount wins over anything a product id might imply.
  assert.equal(products[0].amountMinor, 2600);
  assert.equal(products[0].label, 'USD 26');
  assert.deepEqual(products[0].providers, ['stripe', 'paynow']);
  assert.equal(products[1].currency, 'ZiG');
  assert.equal(products[2].amountMinor, 123456);
  assert.equal(filterGiftCardProducts(null).length, 0);
});

test('validateGiftCardOrderInput whitelists fields and never sends amount or currency', () => {
  const result = validateGiftCardOrderInput({
    productId: '  usd-25  ',
    provider: ' PayNow ',
    method: 'ecocash',
    phone: '  +263 77 100 1001  ',
    purchaserName: '  Tendai Moyo  ',
    purchaserEmail: '  Tendai@Example.com  ',
    recipientName: '  Rudo Ncube  ',
    recipientEmail: '  Rudo@Example.com  ',
    amount: 1,
    amountMinor: 1,
    currency: 'USD',
    status: 'fulfilled',
    price: '0.01',
    reference: 'GCO-INJECTED',
    metadata: { internal: true },
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.value, {
    productId: 'usd-25',
    provider: 'paynow',
    purchaserName: 'Tendai Moyo',
    purchaserEmail: 'tendai@example.com',
    method: 'ecocash',
    phone: '+263 77 100 1001',
    recipientName: 'Rudo Ncube',
    recipientEmail: 'rudo@example.com',
  });
  assert.deepEqual(Object.keys(result.value).sort(), [
    'method',
    'phone',
    'productId',
    'provider',
    'purchaserEmail',
    'purchaserName',
    'recipientEmail',
    'recipientName',
  ]);
  for (const forbidden of ['amount', 'amountMinor', 'currency', 'status', 'price']) {
    assert.equal(forbidden in result.value, false, forbidden);
  }
});

test('validateGiftCardOrderInput omits empty optional fields and empty method', () => {
  const result = validateGiftCardOrderInput({
    ...VALID_ORDER,
    method: '',
    phone: '   ',
    recipientName: '',
    recipientEmail: null,
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, VALID_ORDER);
});

test('validateGiftCardOrderInput enforces provider, method and phone rules', () => {
  const phoneCases = [
    [{ provider: 'paynow', method: 'ecocash' }, 'phone'],
    [{ provider: 'paynow', method: 'ecocash', phone: '  ' }, 'phone'],
    [{ provider: 'paynow', method: 'onemoney' }, 'phone'],
    [{ provider: 'paynow', method: 'innbucks' }, null],
    [{ provider: 'paynow', method: 'paynow' }, null],
    [{ provider: 'stripe', method: 'card' }, null],
    [{ provider: 'stripe', method: 'other' }, null],
  ];

  for (const [override, expectedField] of phoneCases) {
    const result = validateGiftCardOrderInput({ ...VALID_ORDER, ...override });
    assert.equal(result.valid, expectedField === null, JSON.stringify(override));
    if (expectedField) assert.ok(result.errors[expectedField]);
    else assert.deepEqual(result.errors, {});
  }

  const cases = [
    [{ ...VALID_ORDER, productId: '' }, 'productId'],
    [{ ...VALID_ORDER, productId: 'x'.repeat(51) }, 'productId'],
    [{ ...VALID_ORDER, provider: '' }, 'provider'],
    [{ ...VALID_ORDER, provider: 'paypal' }, 'provider'],
    [{ ...VALID_ORDER, provider: 'paynow', method: 'card' }, 'method'],
    [{ ...VALID_ORDER, provider: 'stripe', method: 'ecocash' }, 'method'],
    [{ ...VALID_ORDER, provider: 'stripe', method: 'anything' }, 'method'],
    [{ ...VALID_ORDER, phone: '1'.repeat(41) }, 'phone'],
    [{ ...VALID_ORDER, purchaserName: '   ' }, 'purchaserName'],
    [{ ...VALID_ORDER, purchaserName: 'a'.repeat(201) }, 'purchaserName'],
    [{ ...VALID_ORDER, purchaserEmail: 'not-an-email' }, 'purchaserEmail'],
    [{ ...VALID_ORDER, purchaserEmail: '' }, 'purchaserEmail'],
    [{ ...VALID_ORDER, recipientName: 'a'.repeat(201) }, 'recipientName'],
    [{ ...VALID_ORDER, recipientEmail: 'nope' }, 'recipientEmail'],
  ];

  for (const [input, field] of cases) {
    const result = validateGiftCardOrderInput(input);
    assert.equal(result.valid, false, field);
    assert.ok(result.errors[field], `expected an error for ${field}`);
  }
});

test('mobile-money helper matches the API (EcoCash and OneMoney only)', () => {
  assert.equal(isGiftCardMobileMoneyMethod('paynow', 'ecocash'), true);
  assert.equal(isGiftCardMobileMoneyMethod('paynow', 'onemoney'), true);
  assert.equal(isGiftCardMobileMoneyMethod('paynow', 'innbucks'), false);
  assert.equal(isGiftCardMobileMoneyMethod('paynow', 'paynow'), false);
  assert.equal(isGiftCardMobileMoneyMethod('stripe', 'card'), false);
  assert.equal(defaultGiftCardMethod('stripe'), 'card');
  assert.equal(defaultGiftCardMethod('paynow'), 'paynow');
  assert.equal(defaultGiftCardMethod('other'), '');
});

test('validateGiftCardBalanceInput trims, upper-cases and whitelists code + email', () => {
  const result = validateGiftCardBalanceInput({
    code: '  gift-abcd-efgh  ',
    email: '  Purchaser@Example.com ',
    amount: 100,
    balanceMinor: 999999,
    status: 'active',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    code: 'GIFT-ABCD-EFGH',
    email: 'purchaser@example.com',
  });
  assert.deepEqual(Object.keys(result.value).sort(), ['code', 'email']);

  const invalid = [
    [{ ...result.value, code: 'abc' }, 'code'],
    [{ ...result.value, code: 'a'.repeat(81) }, 'code'],
    [{ ...result.value, code: '    ' }, 'code'],
    [{ ...result.value, email: '' }, 'email'],
    [{ ...result.value, email: 'not-an-email' }, 'email'],
  ];
  for (const [input, field] of invalid) {
    const check = validateGiftCardBalanceInput(input);
    assert.equal(check.valid, false, field);
    assert.ok(check.errors[field]);
  }
});

test('isValidGiftCardOrderId accepts only a 24 character hex ObjectId', () => {
  assert.equal(isValidGiftCardOrderId(ORDER_ID), true);
  assert.equal(isValidGiftCardOrderId('64B7A2F0F1A2B3C4D5E6F711'), true);
  assert.equal(isValidGiftCardOrderId(`${ORDER_ID}0`), false);
  assert.equal(isValidGiftCardOrderId(ORDER_ID.slice(1)), false);
  assert.equal(isValidGiftCardOrderId('zzzzzzzzzzzzzzzzzzzzzzzz'), false);
  assert.equal(isValidGiftCardOrderId(''), false);
  assert.equal(isValidGiftCardOrderId(undefined), false);
  assert.equal(isValidGiftCardOrderId(null), false);
  assert.equal(isValidGiftCardOrderId(123), false);
});

test('receipt token header parsing enforces one bounded, clean string value', () => {
  assert.deepEqual(parseGiftCardReceiptTokenHeader(undefined), {
    present: false,
    token: null,
    valid: true,
  });
  assert.deepEqual(parseGiftCardReceiptTokenHeader('  token-abc  '), {
    present: true,
    token: 'token-abc',
    valid: true,
  });
  assert.equal(parseGiftCardReceiptTokenHeader(['token-abc']).token, 'token-abc');
  assert.equal(parseGiftCardReceiptTokenHeader([]).valid, false);
  assert.equal(
    parseGiftCardReceiptTokenHeader(['a', 'b']).valid,
    false
  );
  assert.equal(parseGiftCardReceiptTokenHeader('').valid, false);
  assert.equal(parseGiftCardReceiptTokenHeader('   ').valid, false);
  assert.equal(parseGiftCardReceiptTokenHeader(123).valid, false);
  assert.equal(parseGiftCardReceiptTokenHeader('bad\nvalue').valid, false);
  assert.equal(parseGiftCardReceiptTokenHeader('x'.repeat(256)).valid, true);
  assert.equal(parseGiftCardReceiptTokenHeader('x'.repeat(257)).valid, false);
});

test('idempotency key parsing and generation match the API pattern', () => {
  assert.deepEqual(parseGiftCardIdempotencyKey(undefined), {
    present: false,
    key: null,
    valid: true,
  });
  assert.deepEqual(parseGiftCardIdempotencyKey(''), {
    present: false,
    key: null,
    valid: true,
  });
  assert.deepEqual(parseGiftCardIdempotencyKey('  order-key-12345678  '), {
    present: true,
    key: 'order-key-12345678',
    valid: true,
  });

  for (const bad of ['short', 'has space', 'bad/slash/key', 'a'.repeat(129), 12]) {
    assert.equal(parseGiftCardIdempotencyKey(bad).valid, false, String(bad));
  }
  assert.equal(parseGiftCardIdempotencyKey(['a', 'b']).valid, false);

  const pattern = /^[A-Za-z0-9._:-]{8,128}$/;
  const first = createGiftCardIdempotencyKey();
  const second = createGiftCardIdempotencyKey();
  assert.match(first, pattern);
  assert.match(second, pattern);
  assert.notEqual(first, second);
});

test('order status labels, tones and polling eligibility cover all seven states', () => {
  const labels = new Set();
  for (const status of GIFT_CARD_ORDER_STATUSES) {
    const meta = giftCardOrderStatusMeta(status);
    assert.equal(meta.label, giftCardOrderStatusLabel(status));
    assert.ok(meta.label);
    assert.ok(meta.tone);
    labels.add(meta.label);
  }
  assert.equal(labels.size, 7);
  assert.equal(giftCardOrderStatusLabel('pending_payment'), 'Awaiting payment');
  assert.equal(giftCardOrderStatusLabel('paid'), 'Payment received');
  assert.equal(giftCardOrderStatusLabel('fulfilled'), 'Gift card ready');
  assert.equal(giftCardOrderStatusLabel('failed'), 'Payment failed');
  assert.equal(giftCardOrderStatusLabel('cancelled'), 'Cancelled');
  assert.equal(giftCardOrderStatusLabel('expired'), 'Expired');
  assert.equal(giftCardOrderStatusLabel('reversed'), 'Reversed');
  assert.equal(giftCardOrderStatusMeta('unknown').label, 'Status unavailable');

  assert.equal(shouldPollGiftCardOrder('pending_payment'), true);
  assert.equal(shouldPollGiftCardOrder('paid'), true);
  for (const status of ['fulfilled', 'failed', 'cancelled', 'expired', 'reversed', undefined]) {
    assert.equal(shouldPollGiftCardOrder(status), false);
  }

  assert.equal(isGiftCardOrderTerminalStatus('fulfilled'), true);
  assert.equal(isGiftCardOrderTerminalStatus('reversed'), true);
  assert.equal(isGiftCardOrderTerminalStatus('pending_payment'), false);
  assert.equal(isGiftCardOrderTerminalStatus('paid'), false);
  assert.ok(GIFT_CARD_POLL_MS >= 4000 && GIFT_CARD_POLL_MS <= 5000);

  assert.equal(giftCardProviderLabel('stripe'), 'Stripe');
  assert.equal(giftCardProviderLabel('paynow'), 'Paynow');
  assert.equal(giftCardProviderLabel('other'), 'Payment provider');
  assert.equal(giftCardMethodLabel('ecocash'), 'EcoCash');
  assert.equal(giftCardMethodLabel('onemoney'), 'OneMoney');
  assert.equal(giftCardMethodLabel('innbucks'), 'InnBucks');
});

test('receipt token storage is keyed by order id, expires and can be forgotten', () => {
  const storage = memoryStorage();
  const expiresAt = new Date(NOW + 5 * DAY_MS).toISOString();

  assert.equal(
    saveGiftCardReceiptToken(
      storage,
      ORDER_ID,
      { token: 'receipt-token-abc', expiresAt },
      NOW
    ),
    true
  );
  assert.equal(readGiftCardReceiptToken(storage, ORDER_ID, NOW), 'receipt-token-abc');
  assert.equal(readGiftCardReceiptToken(storage, OTHER_ORDER_ID, NOW), null);
  assert.equal(
    readGiftCardReceiptToken(storage, ORDER_ID, NOW + 6 * DAY_MS),
    null
  );

  // A missing/expired expiry falls back to 30 days, but is never extended
  // beyond 30 days from now.
  assert.equal(
    saveGiftCardReceiptToken(storage, OTHER_ORDER_ID, { token: 'token-fallback' }, NOW),
    true
  );
  assert.equal(
    readGiftCardReceiptToken(storage, OTHER_ORDER_ID, NOW + 29 * DAY_MS),
    'token-fallback'
  );
  assert.equal(
    readGiftCardReceiptToken(storage, OTHER_ORDER_ID, NOW + 31 * DAY_MS),
    null
  );

  assert.equal(
    saveGiftCardReceiptToken(
      storage,
      OTHER_ORDER_ID,
      { token: 'token-too-long', expiresAt: new Date(NOW + 365 * DAY_MS).toISOString() },
      NOW
    ),
    true
  );
  assert.equal(
    readGiftCardReceiptToken(storage, OTHER_ORDER_ID, NOW + 31 * DAY_MS),
    null
  );
  assert.equal(
    saveGiftCardReceiptToken(
      storage,
      OTHER_ORDER_ID,
      { token: 'expired-token', expiresAt: new Date(NOW - 1).toISOString() },
      NOW
    ),
    false
  );

  assert.equal(readGiftCardReceiptToken(storage, ORDER_ID, NOW), 'receipt-token-abc');
  assert.equal(forgetGiftCardReceiptToken(storage, ORDER_ID, NOW), true);
  assert.equal(readGiftCardReceiptToken(storage, ORDER_ID, NOW), null);
  assert.equal(forgetGiftCardReceiptToken(storage, ORDER_ID, NOW), false);

  // Guarded for server rendering / no storage.
  assert.equal(saveGiftCardReceiptToken(null, ORDER_ID, { token: 'x' }, NOW), false);
  assert.equal(readGiftCardReceiptToken(undefined, ORDER_ID, NOW), null);
  assert.equal(forgetGiftCardReceiptToken(null, ORDER_ID, NOW), false);
  assert.equal(saveGiftCardReceiptToken(memoryStorage(), 'not-an-id', { token: 'x' }, NOW), false);
  assert.equal(readGiftCardReceiptToken(memoryStorage(), 'not-an-id', NOW), null);
});

test('recent-order metadata is non-secret and expires after 30 days', () => {
  const storage = memoryStorage();

  assert.equal(saveGiftCardRecentOrder(storage, ORDER_ID, NOW), true);
  assert.deepEqual(readGiftCardRecentOrder(storage, NOW + DAY_MS), {
    orderId: ORDER_ID,
    savedAt: NOW,
  });
  assert.equal(readGiftCardRecentOrder(storage, NOW + 31 * DAY_MS), null);
  assert.equal(readGiftCardRecentOrder(null, NOW), null);
  assert.equal(saveGiftCardRecentOrder(storage, 'bad-id', NOW), false);

  const stored = storage.getItem('vz.gift-cards.recent-order');
  assert.equal(stored.includes('token'), false);

  assert.equal(forgetGiftCardRecentOrder(storage), true);
  assert.equal(readGiftCardRecentOrder(storage, NOW), null);
});

test('checkout display details persist instructions only, never clientSecret', () => {
  const storage = memoryStorage();

  assert.equal(
    saveGiftCardCheckoutDetails(
      storage,
      ORDER_ID,
      {
        clientSecret: 'cs_test_secret_value',
        pollUrl: 'https://api.example/poll/secret',
        redirectUrl: 'https://paynow.example/checkout',
        instructions: 'Approve the prompt on your phone.',
        authorizationCode: 'AUTH-1234',
        authorizationExpires: '2027-01-01T00:00:00.000Z',
      },
      NOW
    ),
    true
  );

  const details = readGiftCardCheckoutDetails(storage, ORDER_ID, NOW);
  assert.equal(details.instructions, 'Approve the prompt on your phone.');
  assert.equal(details.authorizationCode, 'AUTH-1234');
  assert.equal(details.authorizationExpires, '2027-01-01T00:00:00.000Z');
  assert.equal('clientSecret' in details, false);
  assert.equal('pollUrl' in details, false);
  assert.equal('redirectUrl' in details, false);

  for (const [, raw] of storage.entries()) {
    assert.equal(raw.includes('cs_test_secret_value'), false);
    assert.equal(raw.includes('poll/secret'), false);
  }

  assert.equal(
    readGiftCardCheckoutDetails(storage, ORDER_ID, NOW + 31 * DAY_MS),
    null
  );
  assert.equal(
    saveGiftCardCheckoutDetails(storage, OTHER_ORDER_ID, { clientSecret: 'only' }, NOW),
    false
  );
  assert.equal(forgetGiftCardCheckoutDetails(storage, ORDER_ID, NOW), true);
  assert.equal(readGiftCardCheckoutDetails(storage, ORDER_ID, NOW), null);
  assert.equal(saveGiftCardCheckoutDetails(null, ORDER_ID, { instructions: 'x' }, NOW), false);
});

test('checkout redirect handling only accepts http(s) URLs', () => {
  assert.equal(
    getGiftCardRedirectUrl({ redirectUrl: 'https://paynow.example/checkout?id=1' }),
    'https://paynow.example/checkout?id=1'
  );
  assert.equal(
    getGiftCardRedirectUrl({ redirectUrl: 'http://localhost:3000/pay' }),
    'http://localhost:3000/pay'
  );
  assert.equal(getGiftCardRedirectUrl({ redirectUrl: 'javascript:alert(1)' }), null);
  assert.equal(getGiftCardRedirectUrl({ redirectUrl: 'data:text/html,hi' }), null);
  assert.equal(getGiftCardRedirectUrl({ redirectUrl: 'not a url' }), null);
  assert.equal(getGiftCardRedirectUrl({ redirectUrl: '' }), null);
  assert.equal(getGiftCardRedirectUrl(null), null);

  assert.equal(getGiftCardCheckoutMode({ redirectUrl: 'https://pay.example/x' }), 'redirect');
  assert.equal(getGiftCardCheckoutMode({ instructions: 'Use the app.' }), 'instructions');
  assert.equal(getGiftCardCheckoutMode({ clientSecret: 'cs_123' }), 'client_secret');
  assert.equal(getGiftCardCheckoutMode({}), 'none');
  assert.equal(getGiftCardCheckoutMode(null), 'none');
  assert.equal(
    getGiftCardCheckoutMode({ redirectUrl: 'javascript:alert(1)', clientSecret: 'cs_1' }),
    'client_secret'
  );
});

test('safe error copy is uniform for not-found cases and retention is retry-aware', () => {
  assert.equal(
    giftCardErrorMessage('GIFT_CARD_NOT_FOUND'),
    GIFT_CARD_BALANCE_NOT_FOUND_MESSAGE
  );
  assert.equal(
    giftCardErrorMessage('GIFT_CARD_ORDER_NOT_FOUND'),
    GIFT_CARD_ORDER_NOT_FOUND_MESSAGE
  );
  assert.match(GIFT_CARD_BALANCE_NOT_FOUND_MESSAGE, /couldn't find a gift card/i);
  assert.match(GIFT_CARD_ORDER_NOT_FOUND_MESSAGE, /this browser/i);
  assert.equal(giftCardErrorMessage('SOMETHING_ELSE', 'fallback'), 'fallback');
  assert.match(giftCardErrorMessage('PAYMENT_PROVIDER_ERROR'), /no gift card was issued/i);
  assert.match(giftCardErrorMessage('RATE_LIMITED'), /too many/i);

  assert.equal(isRetryableGiftCardOrderError({ status: 0 }), true);
  assert.equal(isRetryableGiftCardOrderError({ status: 500 }), true);
  assert.equal(isRetryableGiftCardOrderError({ status: 502 }), true);
  assert.equal(isRetryableGiftCardOrderError({ status: 429 }), true);
  assert.equal(isRetryableGiftCardOrderError({ errorCode: 'IDEMPOTENCY_IN_PROGRESS' }), true);
  assert.equal(isRetryableGiftCardOrderError({ status: 400 }), false);
  assert.equal(isRetryableGiftCardOrderError({ status: 409 }), false);
});

test('date formatting is UTC and tolerant of bad values', () => {
  const date = formatGiftCardDate('2027-01-05T10:30:00.000Z');
  assert.match(date, /5 Jan 2027/);
  assert.match(date, /10:30/);
  assert.match(date, /UTC/);
  assert.equal(formatGiftCardDate(''), '');
  assert.equal(formatGiftCardDate('not a date'), '');
  assert.match(formatGiftCardExpiry('2027-01-05T10:30:00.000Z'), /5 Jan 2027/);
  assert.equal(formatGiftCardExpiry(undefined), '');
  assert.equal(GIFT_CARD_RECEIPT_TTL_MS, 30 * DAY_MS);
});

test('the public sitemap includes the gift-card catalogue', () => {
  const xml = buildSitemap({ siteUrl: 'https://example.com' });
  assert.ok(xml.includes('<loc>https://example.com/gift-cards</loc>'));
  assert.ok(!xml.includes('/gift-cards/orders'));
});
