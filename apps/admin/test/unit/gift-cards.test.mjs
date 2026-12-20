import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EMPTY_GIFT_CARD_EXCEPTION_FILTERS,
  EMPTY_GIFT_CARD_FILTERS,
  GIFT_CARD_ERROR_MESSAGES,
  GIFT_CARD_EXCEPTION_KIND_LABELS,
  GIFT_CARD_EXCEPTION_STATUS_LABELS,
  GIFT_CARD_MAX_PAGE_SIZE,
  GIFT_CARD_PAGE_SIZE,
  GIFT_CARD_STATUSES,
  GIFT_CARD_STATUS_LABELS,
  GIFT_CARD_TRANSACTION_TYPES,
  GIFT_CARD_TRANSACTION_TYPE_LABELS,
  canEditGiftCard,
  canVoidGiftCard,
  formatGiftCardDateTime,
  giftCardDateTimeLocalToIso,
  giftCardDateTimeLocalValue,
  giftCardErrorMessage,
  giftCardExceptionKindLabel,
  giftCardExceptionKindTone,
  giftCardExceptionStatusLabel,
  giftCardExceptionStatusTone,
  giftCardMetadataText,
  giftCardProviderLabel,
  giftCardPurchaserLabel,
  giftCardRecipientLabel,
  giftCardReferenceId,
  giftCardStatusLabel,
  giftCardStatusTone,
  giftCardTransactionTypeLabel,
  giftCardTransactionTypeTone,
  giftCardUserLabel,
  isGiftCardObjectId,
  parseGiftCardMetadata,
  validateGiftCardExceptionListQuery,
  validateGiftCardExceptionResolveInput,
  validateGiftCardIssueInput,
  validateGiftCardListQuery,
  validateGiftCardUpdateInput,
  validateGiftCardVoidInput,
} from '../../lib/gift-cards.js';

const USER_ID = 'd'.repeat(24);
const ORDER_ID = 'c'.repeat(24);

test('status, transaction and exception labels fall back safely', () => {
  assert.deepEqual(GIFT_CARD_STATUSES, [
    'active',
    'depleted',
    'void',
    'expired',
  ]);
  assert.deepEqual(GIFT_CARD_TRANSACTION_TYPES, [
    'issue',
    'redeem',
    'refund',
    'void',
    'adjustment',
  ]);
  assert.equal(giftCardStatusLabel('active'), 'Active');
  assert.equal(giftCardStatusLabel('expired'), 'Expired');
  assert.equal(giftCardStatusLabel(''), 'Gift card');
  assert.equal(giftCardStatusLabel('mystery'), 'mystery');
  assert.equal(giftCardStatusTone('void'), 'danger');
  assert.equal(giftCardStatusTone('expired'), 'warning');
  assert.equal(giftCardStatusTone('mystery'), 'neutral');

  assert.equal(giftCardTransactionTypeLabel('redeem'), 'Redemption');
  assert.equal(giftCardTransactionTypeLabel('nope'), 'nope');
  assert.equal(giftCardTransactionTypeLabel(null), 'Transaction');
  assert.equal(giftCardTransactionTypeTone('issue'), 'positive');
  assert.equal(giftCardTransactionTypeTone('void'), 'danger');
  assert.equal(giftCardTransactionTypeTone('nope'), 'neutral');

  assert.deepEqual(GIFT_CARD_EXCEPTION_STATUS_LABELS, {
    open: 'Open',
    resolved: 'Resolved',
  });
  assert.deepEqual(GIFT_CARD_EXCEPTION_KIND_LABELS, {
    refund: 'Refund',
    chargeback: 'Chargeback',
  });
  assert.equal(giftCardExceptionStatusLabel('open'), 'Open');
  assert.equal(giftCardExceptionStatusLabel(undefined), 'Exception');
  assert.equal(giftCardExceptionStatusTone('resolved'), 'positive');
  assert.equal(giftCardExceptionStatusTone('other'), 'neutral');
  assert.equal(giftCardExceptionKindLabel('chargeback'), 'Chargeback');
  assert.equal(giftCardExceptionKindLabel(undefined), 'Reversal');
  assert.equal(giftCardExceptionKindTone('refund'), 'warning');
  assert.equal(giftCardExceptionKindTone('nope'), 'neutral');
  assert.equal(giftCardProviderLabel('stripe'), 'Stripe');
  assert.equal(giftCardProviderLabel('paynow'), 'Paynow');
  assert.equal(giftCardProviderLabel(null), 'Unknown provider');
  assert.equal(GIFT_CARD_STATUS_LABELS.depleted, 'Depleted');
  assert.equal(GIFT_CARD_TRANSACTION_TYPE_LABELS.adjustment, 'Adjustment');
});

test('isGiftCardObjectId accepts 24 hex characters and rejects everything else', () => {
  assert.equal(isGiftCardObjectId(USER_ID), true);
  assert.equal(isGiftCardObjectId('A'.repeat(24)), true);
  assert.equal(isGiftCardObjectId('a'.repeat(23)), false);
  assert.equal(isGiftCardObjectId('g'.repeat(24)), false);
  assert.equal(isGiftCardObjectId(''), false);
  assert.equal(isGiftCardObjectId(null), false);
  assert.equal(isGiftCardObjectId(123), false);
});

test('validateGiftCardListQuery applies defaults and trims filters', () => {
  const empty = validateGiftCardListQuery({});
  assert.equal(empty.valid, true);
  assert.deepEqual(empty.value, { page: 1, limit: GIFT_CARD_PAGE_SIZE });

  const filled = validateGiftCardListQuery({
    status: ' active ',
    currency: 'ZiG',
    search: '  GIFT-ABCD  ',
    page: '2',
    limit: '25',
  });
  assert.equal(filled.valid, true);
  assert.deepEqual(filled.value, {
    status: 'active',
    currency: 'ZiG',
    search: 'GIFT-ABCD',
    page: 2,
    limit: 25,
  });

  const arrays = validateGiftCardListQuery({
    search: ['first', 'second'],
    page: ['3'],
    status: ['void'],
  });
  assert.equal(arrays.valid, true);
  assert.equal(arrays.value.search, 'first');
  assert.equal(arrays.value.page, 3);
  assert.equal(arrays.value.status, 'void');
});

test('validateGiftCardListQuery rejects invalid filters and pagination', () => {
  const result = validateGiftCardListQuery({
    status: 'gone',
    currency: 'EUR',
    search: 's'.repeat(201),
    page: '0',
    limit: String(GIFT_CARD_MAX_PAGE_SIZE + 1),
  });

  assert.equal(result.valid, false);
  assert.deepEqual(Object.keys(result.errors).sort(), [
    'currency',
    'limit',
    'page',
    'search',
    'status',
  ]);
  assert.equal(result.value.status, undefined);
  assert.equal(result.value.currency, undefined);
  assert.equal(result.value.page, undefined);

  assert.equal(validateGiftCardListQuery({ page: '1.5' }).valid, false);
  assert.equal(validateGiftCardListQuery({ page: 'abc' }).valid, false);
  assert.equal(validateGiftCardListQuery({ limit: '0' }).valid, false);
  assert.equal(
    validateGiftCardListQuery({ limit: String(GIFT_CARD_MAX_PAGE_SIZE) }).valid,
    true
  );
  assert.equal(validateGiftCardListQuery({ status: 'expired' }).valid, true);
  assert.equal(validateGiftCardListQuery({ currency: 'USD' }).valid, true);
});

test('validateGiftCardIssueInput accepts the minimal required fields', () => {
  const result = validateGiftCardIssueInput({
    amountMinor: '2500',
    currency: 'USD',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.value, { amountMinor: 2500, currency: 'USD' });
});

test('validateGiftCardIssueInput normalizes the full payload', () => {
  const expiresAt = '2030-05-06T07:08:09.000Z';
  const result = validateGiftCardIssueInput({
    amountMinor: 5000,
    currency: 'ZiG',
    code: ' gift-abc_1 ',
    recipientName: '  Ada Lovelace ',
    recipientEmail: ' ADA@Example.TEST ',
    purchaserName: ' Grace Hopper ',
    purchaserEmail: 'Grace@Example.Test',
    issuedTo: ` ${USER_ID} `,
    expiresAt,
    metadata: '{"campaign":"summer"}',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.value.amountMinor, 5000);
  assert.equal(result.value.currency, 'ZiG');
  assert.equal(result.value.code, 'GIFT-ABC_1');
  assert.equal(result.value.recipientName, 'Ada Lovelace');
  assert.equal(result.value.recipientEmail, 'ada@example.test');
  assert.equal(result.value.purchaserName, 'Grace Hopper');
  assert.equal(result.value.purchaserEmail, 'grace@example.test');
  assert.equal(result.value.issuedTo, USER_ID);
  assert.equal(result.value.expiresAt, expiresAt);
  assert.deepEqual(result.value.metadata, { campaign: 'summer' });
});

test('validateGiftCardIssueInput converts blank optional fields', () => {
  const result = validateGiftCardIssueInput({
    amountMinor: 100,
    currency: 'USD',
    code: '',
    recipientName: '',
    recipientEmail: null,
    purchaserName: null,
    purchaserEmail: '   ',
    issuedTo: '',
    expiresAt: null,
    metadata: '',
  });

  assert.equal(result.valid, true);
  assert.equal(result.value.code, undefined);
  assert.equal(result.value.recipientEmail, null);
  assert.equal(result.value.purchaserName, null);
  assert.equal(result.value.purchaserEmail, null);
  assert.equal(result.value.issuedTo, null);
  assert.equal(result.value.expiresAt, null);
  assert.deepEqual(result.value.metadata, {});
});

test('validateGiftCardIssueInput rejects bad values across every field', () => {
  const result = validateGiftCardIssueInput({
    amountMinor: 0,
    currency: 'EUR',
    code: 'ab',
    recipientName: 'n'.repeat(201),
    recipientEmail: 'not-an-email',
    purchaserName: 42,
    purchaserEmail: 'p'.repeat(260),
    issuedTo: 'not-an-id',
    expiresAt: '2001-01-01T00:00:00.000Z',
    metadata: '[1,2,3]',
  });

  assert.equal(result.valid, false);
  assert.deepEqual(Object.keys(result.errors).sort(), [
    'amountMinor',
    'code',
    'currency',
    'expiresAt',
    'issuedTo',
    'metadata',
    'purchaserEmail',
    'purchaserName',
    'recipientEmail',
    'recipientName',
  ]);
});

test('validateGiftCardIssueInput enforces integer minor amounts', () => {
  const base = { currency: 'USD' };

  assert.equal(validateGiftCardIssueInput({ ...base, amountMinor: 1 }).valid, true);
  assert.equal(validateGiftCardIssueInput({ ...base, amountMinor: '12' }).valid, true);
  assert.equal(validateGiftCardIssueInput({ ...base, amountMinor: '12.0' }).valid, true);
  for (const amountMinor of [
    undefined,
    null,
    '',
    'abc',
    0,
    -5,
    1.5,
    '1.5',
    Number.MAX_SAFE_INTEGER + 1,
    Infinity,
    true,
  ]) {
    const result = validateGiftCardIssueInput({ ...base, amountMinor });
    assert.equal(result.valid, false, `amountMinor ${String(amountMinor)}`);
    assert.ok(result.errors.amountMinor);
  }
});

test('validateGiftCardIssueInput checks code, email, name and reference limits', () => {
  const base = { amountMinor: 500, currency: 'USD' };

  assert.equal(validateGiftCardIssueInput({ ...base, code: 'abc' }).valid, false);
  assert.equal(validateGiftCardIssueInput({ ...base, code: 'a'.repeat(61) }).valid, false);
  assert.equal(validateGiftCardIssueInput({ ...base, code: 'has space' }).valid, false);
  assert.equal(validateGiftCardIssueInput({ ...base, code: 'ok-code' }).valid, true);
  assert.equal(validateGiftCardIssueInput({ ...base, code: null }).valid, true);

  assert.equal(
    validateGiftCardIssueInput({ ...base, recipientName: 'n'.repeat(200) }).valid,
    true
  );
  assert.equal(
    validateGiftCardIssueInput({ ...base, recipientEmail: 'e'.repeat(248) + '@x.test' }).valid,
    false
  );
  assert.equal(
    validateGiftCardIssueInput({ ...base, recipientEmail: 'e'.repeat(247) + '@x.test' }).valid,
    true
  );
  assert.equal(
    validateGiftCardIssueInput({ ...base, recipientEmail: 'bad@' }).valid,
    false
  );
  assert.equal(
    validateGiftCardIssueInput({ ...base, purchaserEmail: 'Good@Example.test' }).value
      .purchaserEmail,
    'good@example.test'
  );
  assert.equal(
    validateGiftCardIssueInput({ ...base, issuedTo: USER_ID.toUpperCase() }).valid,
    true
  );
  assert.equal(
    validateGiftCardIssueInput({ ...base, issuedTo: 'abc' }).errors.issuedTo,
    'Enter a 24-character hex user id, or leave it blank'
  );
  assert.equal(
    validateGiftCardIssueInput({ ...base, expiresAt: 'not-a-date' }).errors.expiresAt,
    'Enter a valid expiry date and time'
  );
  assert.equal(
    validateGiftCardIssueInput({
      ...base,
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    }).errors.expiresAt,
    'Expiry must be in the future'
  );
});

test('validateGiftCardUpdateInput accepts any subset of mutable fields', () => {
  const emailOnly = validateGiftCardUpdateInput({
    recipientEmail: ' NEW@Example.TEST ',
  });
  assert.equal(emailOnly.valid, true);
  assert.deepEqual(emailOnly.value, { recipientEmail: 'new@example.test' });

  const subset = validateGiftCardUpdateInput({
    recipientName: 'Ada',
    metadata: '{"note":"vip"}',
    expiresAt: '2029-01-02T03:04:05.000Z',
  });
  assert.equal(subset.valid, true);
  assert.deepEqual(subset.value, {
    recipientName: 'Ada',
    metadata: { note: 'vip' },
    expiresAt: '2029-01-02T03:04:05.000Z',
  });
});

test('validateGiftCardUpdateInput ignores amount, currency, code and status', () => {
  const result = validateGiftCardUpdateInput({
    recipientName: 'Ada',
    amountMinor: 999999,
    currency: 'ZiG',
    code: 'SOMETHING',
    status: 'void',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, { recipientName: 'Ada' });

  const ignoredOnly = validateGiftCardUpdateInput({
    amountMinor: 999999,
    currency: 'ZiG',
    code: 'SOMETHING',
    status: 'void',
  });
  assert.equal(ignoredOnly.valid, false);
  assert.equal(ignoredOnly.errors.form, 'Provide at least one field to update');
});

test('validateGiftCardUpdateInput clears nullable fields with null or blank', () => {
  const result = validateGiftCardUpdateInput({
    recipientName: null,
    recipientEmail: '',
    purchaserName: '   ',
    purchaserEmail: null,
    issuedTo: '',
    expiresAt: null,
    metadata: '',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    recipientName: null,
    recipientEmail: null,
    purchaserName: null,
    purchaserEmail: null,
    issuedTo: null,
    expiresAt: null,
    metadata: {},
  });
});

test('validateGiftCardUpdateInput rejects empty and invalid updates', () => {
  const empty = validateGiftCardUpdateInput({});
  assert.equal(empty.valid, false);
  assert.deepEqual(Object.keys(empty.errors), ['form']);

  const invalid = validateGiftCardUpdateInput({
    recipientEmail: 'not-an-email',
    issuedTo: 'abc',
    expiresAt: 'not-a-date',
    metadata: 'not json',
  });
  assert.equal(invalid.valid, false);
  assert.deepEqual(Object.keys(invalid.errors).sort(), [
    'expiresAt',
    'issuedTo',
    'metadata',
    'recipientEmail',
  ]);

  // The API permits editing the expiry to a past date; only issuing requires
  // a future date.
  const past = validateGiftCardUpdateInput({
    expiresAt: '2001-01-01T00:00:00.000Z',
  });
  assert.equal(past.valid, true);
  assert.equal(past.value.expiresAt, '2001-01-01T00:00:00.000Z');
});

test('validateGiftCardVoidInput trims the reason and allows null', () => {
  assert.deepEqual(validateGiftCardVoidInput({}).value, { reason: null });
  assert.deepEqual(validateGiftCardVoidInput({ reason: null }).value, {
    reason: null,
  });
  assert.deepEqual(validateGiftCardVoidInput({ reason: '   ' }).value, {
    reason: null,
  });
  assert.deepEqual(
    validateGiftCardVoidInput({ reason: '  Issued in error  ' }).value,
    { reason: 'Issued in error' }
  );

  const tooLong = validateGiftCardVoidInput({ reason: 'x'.repeat(501) });
  assert.equal(tooLong.valid, false);
  assert.ok(tooLong.errors.reason);

  assert.equal(validateGiftCardVoidInput({ reason: 42 }).valid, false);
  assert.equal(validateGiftCardVoidInput({ reason: 'x'.repeat(500) }).valid, true);
});

test('validateGiftCardExceptionListQuery applies filters and defaults', () => {
  const empty = validateGiftCardExceptionListQuery({});
  assert.equal(empty.valid, true);
  assert.deepEqual(empty.value, { page: 1, limit: GIFT_CARD_PAGE_SIZE });

  const filled = validateGiftCardExceptionListQuery({
    status: 'open',
    order: ` ${ORDER_ID} `,
    page: '2',
    limit: '50',
  });
  assert.equal(filled.valid, true);
  assert.deepEqual(filled.value, {
    status: 'open',
    order: ORDER_ID,
    page: 2,
    limit: 50,
  });

  const invalid = validateGiftCardExceptionListQuery({
    status: 'closed',
    order: 'abc',
    page: '0',
    limit: '101',
  });
  assert.equal(invalid.valid, false);
  assert.deepEqual(Object.keys(invalid.errors).sort(), [
    'limit',
    'order',
    'page',
    'status',
  ]);
  assert.equal(validateGiftCardExceptionListQuery({ status: 'resolved' }).valid, true);
});

test('validateGiftCardExceptionResolveInput requires a trimmed resolution', () => {
  assert.deepEqual(
    validateGiftCardExceptionResolveInput({ resolution: '  Refunded in full  ' }).value,
    { resolution: 'Refunded in full' }
  );

  for (const resolution of [undefined, null, '', '   ', 42]) {
    const result = validateGiftCardExceptionResolveInput({ resolution });
    assert.equal(result.valid, false, `resolution ${String(resolution)}`);
    assert.equal(result.errors.resolution, 'Enter a resolution note');
  }

  const tooLong = validateGiftCardExceptionResolveInput({
    resolution: 'x'.repeat(1001),
  });
  assert.equal(tooLong.valid, false);
  assert.match(tooLong.errors.resolution, /1000 characters or fewer/);

  assert.equal(
    validateGiftCardExceptionResolveInput({ resolution: 'x'.repeat(1000) }).valid,
    true
  );
});

test('parseGiftCardMetadata accepts objects, JSON text and blanks', () => {
  assert.deepEqual(parseGiftCardMetadata(undefined), {
    valid: true,
    value: undefined,
  });
  assert.deepEqual(parseGiftCardMetadata(null), { valid: true, value: {} });
  assert.deepEqual(parseGiftCardMetadata(''), { valid: true, value: {} });
  assert.deepEqual(parseGiftCardMetadata('   '), { valid: true, value: {} });
  assert.deepEqual(parseGiftCardMetadata('{"a":1}'), {
    valid: true,
    value: { a: 1 },
  });
  assert.deepEqual(parseGiftCardMetadata({ a: [1, 2] }), {
    valid: true,
    value: { a: [1, 2] },
  });

  assert.equal(parseGiftCardMetadata('not json').valid, false);
  assert.equal(parseGiftCardMetadata('not json').error, 'Metadata must be valid JSON');
  assert.equal(parseGiftCardMetadata('[1,2]').error, 'Metadata must be a JSON object');
  assert.equal(parseGiftCardMetadata('"text"').error, 'Metadata must be a JSON object');
  assert.equal(parseGiftCardMetadata([1, 2]).error, 'Metadata must be a JSON object');
});

test('giftCardMetadataText pretty-prints metadata and blanks empty values', () => {
  assert.equal(giftCardMetadataText({}), '');
  assert.equal(giftCardMetadataText(null), '');
  assert.equal(giftCardMetadataText({ a: 1 }), '{\n  "a": 1\n}');
});

test('giftCardErrorMessage prefers known codes then the API message', () => {
  assert.equal(
    giftCardErrorMessage({ errorCode: 'GIFT_CARD_NOT_FOUND', message: 'raw' }),
    GIFT_CARD_ERROR_MESSAGES.GIFT_CARD_NOT_FOUND
  );
  assert.equal(
    giftCardErrorMessage({ errorCode: 'GIFT_CARD_DUPLICATE' }),
    GIFT_CARD_ERROR_MESSAGES.GIFT_CARD_DUPLICATE
  );
  assert.equal(
    giftCardErrorMessage({ errorCode: 'GIFT_CARD_VOID' }),
    GIFT_CARD_ERROR_MESSAGES.GIFT_CARD_VOID
  );
  assert.equal(
    giftCardErrorMessage({ errorCode: 'GIFT_CARD_INVALID' }),
    GIFT_CARD_ERROR_MESSAGES.GIFT_CARD_INVALID
  );
  assert.equal(
    giftCardErrorMessage({ errorCode: 'GIFT_CARD_EXCEPTION_NOT_FOUND' }),
    GIFT_CARD_ERROR_MESSAGES.GIFT_CARD_EXCEPTION_NOT_FOUND
  );
  assert.equal(
    giftCardErrorMessage({ message: 'The API said no' }),
    'The API said no'
  );
  assert.equal(giftCardErrorMessage({}), 'We could not complete that gift card request. Please try again.');
  assert.equal(giftCardErrorMessage(null, 'Custom fallback'), 'Custom fallback');
  assert.equal(giftCardErrorMessage('GIFT_CARD_VOID'), GIFT_CARD_ERROR_MESSAGES.GIFT_CARD_VOID);
});

test('reference, contact and actor labels tolerate missing fields', () => {
  assert.equal(giftCardReferenceId(ORDER_ID), ORDER_ID);
  assert.equal(giftCardReferenceId({ id: ORDER_ID }), ORDER_ID);
  assert.equal(giftCardReferenceId({ _id: ORDER_ID }), ORDER_ID);
  assert.equal(giftCardReferenceId({ id: '', _id: ORDER_ID }), '');
  assert.equal(giftCardReferenceId(null), '');
  assert.equal(giftCardReferenceId(undefined), '');

  assert.equal(giftCardUserLabel({ username: 'admin', email: 'a@b.test' }), 'admin');
  assert.equal(giftCardUserLabel({ email: 'a@b.test' }), 'a@b.test');
  assert.equal(giftCardUserLabel(USER_ID), USER_ID);
  assert.equal(giftCardUserLabel(null), '—');

  const card = {
    recipientName: 'Ada Lovelace',
    recipientEmail: 'ada@example.test',
    purchaserName: '',
    purchaserEmail: 'grace@example.test',
  };
  assert.equal(giftCardRecipientLabel(card), 'Ada Lovelace');
  assert.equal(giftCardRecipientLabel({ recipientEmail: 'ada@example.test' }), 'ada@example.test');
  assert.equal(giftCardRecipientLabel({}), 'No recipient');
  assert.equal(giftCardPurchaserLabel(card), 'grace@example.test');
  assert.equal(giftCardPurchaserLabel({}), '—');
});

test('canEditGiftCard and canVoidGiftCard only block void cards', () => {
  assert.equal(canEditGiftCard({ status: 'active' }), true);
  assert.equal(canEditGiftCard({ status: 'depleted' }), true);
  assert.equal(canEditGiftCard({ status: 'expired' }), true);
  assert.equal(canEditGiftCard({ status: 'void' }), false);
  assert.equal(canEditGiftCard(null), false);
  assert.equal(canVoidGiftCard({ status: 'active' }), true);
  assert.equal(canVoidGiftCard({ status: 'void' }), false);
  assert.equal(canVoidGiftCard(null), false);
});

test('formatGiftCardDateTime renders missing and invalid dates as an em dash', () => {
  assert.equal(formatGiftCardDateTime(null), '—');
  assert.equal(formatGiftCardDateTime(undefined), '—');
  assert.equal(formatGiftCardDateTime(''), '—');
  assert.equal(formatGiftCardDateTime('not-a-date'), '—');

  const formatted = formatGiftCardDateTime('2030-01-02T03:04:05.000Z');
  assert.equal(typeof formatted, 'string');
  assert.notEqual(formatted, '—');
  assert.match(formatted, /2030/);
});

test('datetime-local conversion helpers round-trip a local date', () => {
  const iso = '2030-05-06T12:34:56.000Z';
  const local = giftCardDateTimeLocalValue(iso);
  const date = new Date(iso);
  const pad = (part) => String(part).padStart(2, '0');
  assert.equal(
    local,
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
      date.getDate()
    )}T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
  assert.equal(
    new Date(giftCardDateTimeLocalToIso(local)).getTime(),
    new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes()
    ).getTime()
  );
  assert.equal(giftCardDateTimeLocalValue(null), '');
  assert.equal(giftCardDateTimeLocalValue('not-a-date'), '');
  assert.equal(giftCardDateTimeLocalToIso(''), '');
  assert.equal(giftCardDateTimeLocalToIso('not-a-date'), '');
});

test('empty filter constants expose the expected shapes', () => {
  assert.deepEqual(EMPTY_GIFT_CARD_FILTERS, {
    status: '',
    currency: '',
    search: '',
  });
  assert.deepEqual(EMPTY_GIFT_CARD_EXCEPTION_FILTERS, {
    status: '',
    order: '',
  });
});
