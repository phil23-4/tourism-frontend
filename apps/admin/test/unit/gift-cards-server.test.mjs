import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  GIFT_CARDS_API,
  GIFT_CARD_EXCEPTIONS_API,
  buildGiftCardExceptionListPath,
  buildGiftCardListPath,
  getAdminGiftCard,
  issueAdminGiftCard,
  listAdminGiftCardExceptions,
  listAdminGiftCards,
  normalizeGiftCardIds,
  resolveAdminGiftCardException,
  updateAdminGiftCard,
  voidAdminGiftCard,
} from '../../lib/gift-cards-server.js';
import {
  GIFT_CARD_PAGE_SIZE,
  validateGiftCardIssueInput,
} from '../../lib/gift-cards.js';

const GIFT_CARD_ID = 'a'.repeat(24);
const EXCEPTION_ID = 'b'.repeat(24);
const ORDER_ID = 'c'.repeat(24);
const USER_ID = 'd'.repeat(24);
const REVERSAL_ID = 'e'.repeat(24);
const BOOKING_ID = 'f'.repeat(24);
const TRANSACTION_ID = '1'.repeat(24);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const GIFT_CARD = {
  _id: GIFT_CARD_ID,
  code: 'GIFT-ABCD-EFGH-IJKL',
  initialAmountMinor: 5000,
  balanceMinor: 2500,
  currency: 'USD',
  status: 'active',
  recipientName: 'Ada Lovelace',
  recipientEmail: 'ada@example.test',
  purchaserName: 'Grace Hopper',
  purchaserEmail: 'grace@example.test',
  issuedTo: USER_ID,
  expiresAt: '2030-01-01T00:00:00.000Z',
  issuedBy: { _id: USER_ID, username: 'admin', email: 'admin@example.test' },
  sourceOrder: ORDER_ID,
  voidedAt: null,
  voidReason: null,
  metadata: { campaign: 'summer' },
  __v: 0,
};

const TRANSACTION = {
  _id: TRANSACTION_ID,
  giftCard: GIFT_CARD_ID,
  booking: {
    _id: BOOKING_ID,
    status: 'confirmed',
    paymentStatus: 'paid',
    currency: 'USD',
  },
  type: 'redeem',
  amountMinor: 2500,
  currency: 'USD',
  balanceAfterMinor: 2500,
  actor: { _id: USER_ID, username: 'admin', email: 'admin@example.test' },
  metadata: { code: 'GIFT-ABCD-EFGH-IJKL' },
  __v: 0,
};

const EXCEPTION = {
  _id: EXCEPTION_ID,
  order: ORDER_ID,
  giftCard: GIFT_CARD_ID,
  reversal: REVERSAL_ID,
  provider: 'stripe',
  kind: 'chargeback',
  providerReversalId: 're_123',
  shortfallMinor: 1500,
  currency: 'USD',
  status: 'open',
  resolution: null,
  resolvedBy: null,
  resolvedAt: null,
  __v: 0,
};

function createSession(handler) {
  const calls = [];

  return {
    calls,
    async request(path, options) {
      calls.push({ path, options });
      return handler(path, options);
    },
  };
}

function json(data) {
  return { ok: true, data };
}

function isValidationError(error) {
  return (
    error instanceof AdminBffError &&
    error.status === 400 &&
    error.errorCode === 'VALIDATION_ERROR'
  );
}

function isServerError(error) {
  return error instanceof AdminBffError && error.status === 502;
}

test('normalizeGiftCardIds converts nested _id fields and strips __v', () => {
  const at = new Date('2030-01-01T00:00:00.000Z');
  const normalized = normalizeGiftCardIds({
    _id: 'outer',
    __v: 0,
    nested: { _id: 'inner', __v: 4, label: 'child' },
    list: [{ _id: 'one' }, { _id: 'two' }],
    at,
  });

  assert.deepEqual(normalized, {
    id: 'outer',
    nested: { id: 'inner', label: 'child' },
    list: [{ id: 'one' }, { id: 'two' }],
    at,
  });
  assert.equal(normalized.at, at);
  assert.deepEqual(normalizeGiftCardIds({ id: 'first', _id: 'second' }), {
    id: 'first',
  });
  assert.equal(normalizeGiftCardIds(null), null);
  assert.equal(normalizeGiftCardIds('value'), 'value');
  assert.equal(normalizeGiftCardIds(7), 7);
  assert.deepEqual(normalizeGiftCardIds([{ _id: 'a' }]), [{ id: 'a' }]);
});

test('listAdminGiftCards validates and maps the API list envelope', async () => {
  const session = createSession((path) => {
    assert.match(path, /^\/v1\/admin\/gift-cards\?/);
    return json({
      status: 'success',
      giftCards: {
        results: [GIFT_CARD],
        page: 2,
        limit: 10,
        totalPages: 3,
        totalResults: 21,
      },
    });
  });

  const result = await listAdminGiftCards(session, {
    status: 'active',
    currency: 'USD',
    search: '  ada  ',
    page: '2',
    limit: '10',
  });

  assert.equal(session.calls.length, 1);
  assert.deepEqual(session.calls[0].options, {});

  const url = new URL(session.calls[0].path, 'http://localhost');
  assert.equal(url.pathname, GIFT_CARDS_API);
  assert.equal(url.searchParams.get('status'), 'active');
  assert.equal(url.searchParams.get('currency'), 'USD');
  assert.equal(url.searchParams.get('search'), 'ada');
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');

  assert.equal(result.giftCards.length, 1);
  assert.equal(result.giftCards[0].id, GIFT_CARD_ID);
  assert.equal(result.giftCards[0]._id, undefined);
  assert.equal(result.giftCards[0].issuedBy.id, USER_ID);
  assert.equal(result.giftCards[0].issuedBy.username, 'admin');
  assert.equal(result.giftCards[0].createdAt, undefined);
  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);

  const defaults = createSession(() =>
    json({
      giftCards: {
        results: [],
        page: 1,
        limit: GIFT_CARD_PAGE_SIZE,
        totalPages: 0,
        totalResults: 0,
      },
    })
  );
  await listAdminGiftCards(defaults, {});
  const defaultUrl = new URL(defaults.calls[0].path, 'http://localhost');
  assert.equal(defaultUrl.searchParams.get('page'), '1');
  assert.equal(
    defaultUrl.searchParams.get('limit'),
    String(GIFT_CARD_PAGE_SIZE)
  );
  assert.equal(defaultUrl.searchParams.has('search'), false);
  assert.equal(defaultUrl.searchParams.has('status'), false);
  assert.equal(defaultUrl.searchParams.has('currency'), false);
});

test('listAdminGiftCards rejects bad queries before calling the API', async () => {
  const session = createSession(() => json({}));

  await assert.rejects(
    () => listAdminGiftCards(session, { status: 'gone' }),
    isValidationError
  );
  await assert.rejects(
    () => listAdminGiftCards(session, { currency: 'EUR' }),
    isValidationError
  );
  await assert.rejects(
    () => listAdminGiftCards(session, { page: '0' }),
    isValidationError
  );
  await assert.rejects(
    () => listAdminGiftCards(session, { limit: '101' }),
    (error) => isValidationError(error) && Boolean(error.errors.limit)
  );
  assert.equal(session.calls.length, 0);
});

test('listAdminGiftCards rejects malformed list envelopes with a 502', async () => {
  const missingCollection = createSession(() =>
    json({ status: 'success', giftCards: null })
  );
  await assert.rejects(
    () => listAdminGiftCards(missingCollection, {}),
    (error) =>
      isServerError(error) &&
      /unexpected gift card list response/i.test(error.message)
  );

  const missingId = createSession(() =>
    json({ giftCards: { results: [{ code: 'NO-ID' }], page: 1, limit: 25 } })
  );
  await assert.rejects(
    () => listAdminGiftCards(missingId, {}),
    isServerError
  );

  const notObject = createSession(() =>
    json({ giftCards: { results: ['nope'], page: 1, limit: 25 } })
  );
  await assert.rejects(() => listAdminGiftCards(notObject, {}), isServerError);
});

test('getAdminGiftCard normalizes the gift card and transaction history', async () => {
  const older = {
    ...TRANSACTION,
    _id: '2'.repeat(24),
    type: 'issue',
    actor: null,
    booking: null,
    balanceAfterMinor: 5000,
  };
  const session = createSession((path) => {
    assert.equal(path, `${GIFT_CARDS_API}/${GIFT_CARD_ID}`);
    return json({
      status: 'success',
      giftCard: GIFT_CARD,
      transactions: [older, TRANSACTION],
    });
  });

  const result = await getAdminGiftCard(session, GIFT_CARD_ID);

  assert.equal(session.calls.length, 1);
  assert.deepEqual(session.calls[0].options, {});
  assert.equal(result.giftCard.id, GIFT_CARD_ID);
  assert.equal(result.giftCard._id, undefined);
  assert.equal(result.giftCard.issuedBy.id, USER_ID);
  assert.equal(result.giftCard.createdAt, undefined);
  assert.equal(result.transactions.length, 2);
  assert.equal(result.transactions[0].id, older._id);
  assert.equal(result.transactions[0].actor, null);
  assert.equal(result.transactions[1].id, TRANSACTION_ID);
  assert.equal(result.transactions[1].actor.id, USER_ID);
  assert.equal(result.transactions[1].booking.id, BOOKING_ID);
  assert.equal(result.transactions[1].booking.status, 'confirmed');
});

test('getAdminGiftCard validates ids and rejects malformed detail responses', async () => {
  const session = createSession(() => json({}));

  await assert.rejects(
    () => getAdminGiftCard(session, 'not-an-id'),
    (error) =>
      error instanceof AdminBffError &&
      error.status === 400 &&
      error.message === 'Invalid gift card id'
  );
  assert.equal(session.calls.length, 0);

  const missingTransactions = createSession(() =>
    json({ giftCard: GIFT_CARD })
  );
  await assert.rejects(
    () => getAdminGiftCard(missingTransactions, GIFT_CARD_ID),
    (error) =>
      isServerError(error) &&
      /unexpected gift card detail response/i.test(error.message)
  );

  const badTransactions = createSession(() =>
    json({ giftCard: GIFT_CARD, transactions: 'nope' })
  );
  await assert.rejects(
    () => getAdminGiftCard(badTransactions, GIFT_CARD_ID),
    isServerError
  );

  const missingCard = createSession(() =>
    json({ giftCard: null, transactions: [] })
  );
  await assert.rejects(
    () => getAdminGiftCard(missingCard, GIFT_CARD_ID),
    isServerError
  );

  const missingTransactionId = createSession(() =>
    json({
      giftCard: GIFT_CARD,
      transactions: [{ type: 'issue' }],
    })
  );
  await assert.rejects(
    () => getAdminGiftCard(missingTransactionId, GIFT_CARD_ID),
    isServerError
  );
});

test('issueAdminGiftCard posts a validated body with an idempotency key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, GIFT_CARDS_API);
    assert.equal(options.method, 'POST');
    return json({
      status: 'success',
      giftCard: {
        ...GIFT_CARD,
        code: 'SAVE10',
        initialAmountMinor: 1500,
        balanceMinor: 1500,
      },
    });
  });

  const giftCard = await issueAdminGiftCard(session, {
    amountMinor: '1500',
    currency: 'USD',
    code: ' save10 ',
    metadata: '',
  });

  const options = session.calls[0].options;
  assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
  assert.deepEqual(options.body, {
    amountMinor: 1500,
    currency: 'USD',
    code: 'SAVE10',
    metadata: {},
  });
  assert.equal(giftCard.id, GIFT_CARD_ID);
  assert.equal(giftCard._id, undefined);
  assert.equal(giftCard.code, 'SAVE10');
  assert.equal(giftCard.issuedBy.id, USER_ID);

  const second = createSession(() =>
    json({ giftCard: { ...GIFT_CARD, code: 'SAVE10' } })
  );
  await issueAdminGiftCard(second, { amountMinor: 1500, currency: 'USD' });
  assert.notEqual(
    options.headers['Idempotency-Key'],
    second.calls[0].options.headers['Idempotency-Key']
  );
});

test('issueAdminGiftCard validates input and rejects unexpected envelopes', async () => {
  const session = createSession(() => json({}));

  await assert.rejects(
    () => issueAdminGiftCard(session, { amountMinor: 0, currency: 'USD' }),
    isValidationError
  );
  await assert.rejects(
    () => issueAdminGiftCard(session, { amountMinor: 100, currency: 'EUR' }),
    isValidationError
  );
  assert.equal(session.calls.length, 0);

  const missing = createSession(() => json({ giftCard: { code: 'X' } }));
  await assert.rejects(
    () => issueAdminGiftCard(missing, { amountMinor: 100, currency: 'USD' }),
    (error) =>
      isServerError(error) &&
      /unexpected gift card response/i.test(error.message)
  );
});

test('updateAdminGiftCard patches only allowed fields with an idempotency key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `${GIFT_CARDS_API}/${GIFT_CARD_ID}`);
    assert.equal(options.method, 'PATCH');
    return json({
      status: 'success',
      giftCard: { ...GIFT_CARD, recipientName: 'Ada', metadata: {} },
    });
  });

  const giftCard = await updateAdminGiftCard(session, GIFT_CARD_ID, {
    recipientName: '  Ada  ',
    metadata: '',
    amountMinor: 999999,
    currency: 'ZiG',
    code: 'IGNORED',
    status: 'void',
  });

  const options = session.calls[0].options;
  assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
  assert.deepEqual(options.body, { recipientName: 'Ada', metadata: {} });
  assert.equal(giftCard.id, GIFT_CARD_ID);
  assert.equal(giftCard._id, undefined);

  const empty = createSession(() => json({}));
  await assert.rejects(
    () => updateAdminGiftCard(empty, GIFT_CARD_ID, {}),
    isValidationError
  );
  await assert.rejects(
    () => updateAdminGiftCard(empty, GIFT_CARD_ID, { amountMinor: 20 }),
    isValidationError
  );
  await assert.rejects(
    () => updateAdminGiftCard(empty, 'not-an-id', { recipientName: 'Ada' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(empty.calls.length, 0);

  const malformed = createSession(() => json({ giftCard: null }));
  await assert.rejects(
    () =>
      updateAdminGiftCard(malformed, GIFT_CARD_ID, {
        recipientName: 'Ada',
      }),
    isServerError
  );
});

test('voidAdminGiftCard posts the optional reason with an idempotency key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `${GIFT_CARDS_API}/${GIFT_CARD_ID}/void`);
    assert.equal(options.method, 'POST');
    return json({
      status: 'success',
      giftCard: {
        ...GIFT_CARD,
        status: 'void',
        balanceMinor: 0,
        voidedAt: '2030-01-02T00:00:00.000Z',
        voidReason: 'Issued in error',
      },
    });
  });

  const giftCard = await voidAdminGiftCard(session, GIFT_CARD_ID, {
    reason: '  Issued in error  ',
  });

  const options = session.calls[0].options;
  assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
  assert.deepEqual(options.body, { reason: 'Issued in error' });
  assert.equal(giftCard.status, 'void');
  assert.equal(giftCard.balanceMinor, 0);
  assert.equal(giftCard.id, GIFT_CARD_ID);

  const noReason = createSession(() =>
    json({ giftCard: { ...GIFT_CARD, status: 'void' } })
  );
  await voidAdminGiftCard(noReason, GIFT_CARD_ID, {});
  assert.deepEqual(noReason.calls[0].options.body, { reason: null });

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () =>
      voidAdminGiftCard(invalid, GIFT_CARD_ID, { reason: 'x'.repeat(501) }),
    isValidationError
  );
  await assert.rejects(
    () => voidAdminGiftCard(invalid, 'not-an-id', {}),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);

  const malformed = createSession(() => json({ giftCard: {} }));
  await assert.rejects(
    () => voidAdminGiftCard(malformed, GIFT_CARD_ID, {}),
    isServerError
  );
});

test('listAdminGiftCardExceptions maps filters, paging and the list envelope', async () => {
  const resolved = {
    ...EXCEPTION,
    _id: '9'.repeat(24),
    status: 'resolved',
    resolution: 'Refunded manually',
    resolvedBy: USER_ID,
    resolvedAt: '2030-01-03T00:00:00.000Z',
  };
  const session = createSession((path) => {
    assert.match(path, /^\/v1\/admin\/gift-card-orders\/exceptions\?/);
    return json({
      status: 'success',
      exceptions: {
        results: [EXCEPTION, resolved],
        page: 2,
        limit: 10,
        totalPages: 4,
        totalResults: 31,
      },
    });
  });

  const result = await listAdminGiftCardExceptions(session, {
    status: 'open',
    order: ` ${ORDER_ID} `,
    page: '2',
    limit: '10',
  });

  assert.equal(session.calls.length, 1);
  assert.deepEqual(session.calls[0].options, {});

  const url = new URL(session.calls[0].path, 'http://localhost');
  assert.equal(url.pathname, GIFT_CARD_EXCEPTIONS_API);
  assert.equal(url.searchParams.get('status'), 'open');
  assert.equal(url.searchParams.get('order'), ORDER_ID);
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');

  assert.equal(result.exceptions.length, 2);
  assert.equal(result.exceptions[0].id, EXCEPTION_ID);
  assert.equal(result.exceptions[0]._id, undefined);
  assert.equal(result.exceptions[0].order, ORDER_ID);
  assert.equal(result.exceptions[1].id, resolved._id);
  assert.equal(result.exceptions[1].status, 'resolved');
  assert.equal(result.exceptions[1].resolvedBy, USER_ID);
  assert.equal(result.page, 2);
  assert.equal(result.totalPages, 4);
  assert.equal(result.totalResults, 31);

  const defaults = createSession(() =>
    json({
      exceptions: {
        results: [],
        page: 1,
        limit: GIFT_CARD_PAGE_SIZE,
        totalPages: 0,
        totalResults: 0,
      },
    })
  );
  await listAdminGiftCardExceptions(defaults, {});
  const defaultUrl = new URL(defaults.calls[0].path, 'http://localhost');
  assert.equal(defaultUrl.searchParams.has('status'), false);
  assert.equal(defaultUrl.searchParams.has('order'), false);
  assert.equal(defaultUrl.searchParams.get('page'), '1');
  assert.equal(
    defaultUrl.searchParams.get('limit'),
    String(GIFT_CARD_PAGE_SIZE)
  );
});

test('listAdminGiftCardExceptions rejects bad queries and malformed envelopes', async () => {
  const session = createSession(() => json({}));

  await assert.rejects(
    () => listAdminGiftCardExceptions(session, { status: 'closed' }),
    isValidationError
  );
  await assert.rejects(
    () => listAdminGiftCardExceptions(session, { order: 'abc' }),
    (error) => isValidationError(error) && Boolean(error.errors.order)
  );
  await assert.rejects(
    () => listAdminGiftCardExceptions(session, { page: '0' }),
    isValidationError
  );
  await assert.rejects(
    () => listAdminGiftCardExceptions(session, { limit: '101' }),
    isValidationError
  );
  assert.equal(session.calls.length, 0);

  const missing = createSession(() => json({ exceptions: null }));
  await assert.rejects(
    () => listAdminGiftCardExceptions(missing, {}),
    (error) =>
      isServerError(error) &&
      /unexpected gift card exception list response/i.test(error.message)
  );

  const missingId = createSession(() =>
    json({ exceptions: { results: [{ status: 'open' }], page: 1, limit: 25 } })
  );
  await assert.rejects(
    () => listAdminGiftCardExceptions(missingId, {}),
    isServerError
  );
});

test('resolveAdminGiftCardException posts a trimmed resolution and unwraps the exception', async () => {
  const session = createSession((path, options) => {
    assert.equal(
      path,
      `${GIFT_CARD_EXCEPTIONS_API}/${EXCEPTION_ID}/resolve`
    );
    assert.equal(options.method, 'POST');
    return json({
      status: 'success',
      exception: {
        ...EXCEPTION,
        status: 'resolved',
        resolution: 'Refunded manually',
        resolvedBy: USER_ID,
        resolvedAt: '2030-01-03T00:00:00.000Z',
      },
    });
  });

  const exception = await resolveAdminGiftCardException(
    session,
    EXCEPTION_ID,
    { resolution: '  Refunded manually  ' }
  );

  const options = session.calls[0].options;
  assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
  assert.deepEqual(options.body, { resolution: 'Refunded manually' });
  assert.equal(exception.id, EXCEPTION_ID);
  assert.equal(exception._id, undefined);
  assert.equal(exception.status, 'resolved');
  assert.equal(exception.resolution, 'Refunded manually');
  assert.equal(exception.resolvedBy, USER_ID);
  assert.equal(exception.resolvedAt, '2030-01-03T00:00:00.000Z');

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => resolveAdminGiftCardException(invalid, EXCEPTION_ID, { resolution: ' ' }),
    isValidationError
  );
  await assert.rejects(
    () =>
      resolveAdminGiftCardException(invalid, EXCEPTION_ID, {
        resolution: 'x'.repeat(1001),
      }),
    isValidationError
  );
  await assert.rejects(
    () => resolveAdminGiftCardException(invalid, 'not-an-id', { resolution: 'ok' }),
    (error) =>
      error instanceof AdminBffError &&
      error.status === 400 &&
      error.message === 'Invalid gift card exception id'
  );
  assert.equal(invalid.calls.length, 0);

  const malformed = createSession(() => json({ exception: null }));
  await assert.rejects(
    () =>
      resolveAdminGiftCardException(malformed, EXCEPTION_ID, {
        resolution: 'ok',
      }),
    (error) =>
      isServerError(error) &&
      /unexpected gift card exception response/i.test(error.message)
  );
});

test('list path builders include only populated filters', () => {
  const plain = buildGiftCardListPath({ page: 1, limit: 25 });
  assert.equal(plain, '/v1/admin/gift-cards?page=1&limit=25');

  const filtered = buildGiftCardListPath({
    page: 2,
    limit: 10,
    status: 'void',
    currency: 'ZiG',
    search: 'GIFT',
  });
  const url = new URL(filtered, 'http://localhost');
  assert.equal(url.searchParams.get('status'), 'void');
  assert.equal(url.searchParams.get('currency'), 'ZiG');
  assert.equal(url.searchParams.get('search'), 'GIFT');

  const exceptions = buildGiftCardExceptionListPath({
    page: 1,
    limit: 25,
    order: ORDER_ID,
    status: 'resolved',
  });
  const exceptionUrl = new URL(exceptions, 'http://localhost');
  assert.equal(exceptionUrl.pathname, GIFT_CARD_EXCEPTIONS_API);
  assert.equal(exceptionUrl.searchParams.get('order'), ORDER_ID);
  assert.equal(exceptionUrl.searchParams.get('status'), 'resolved');
  assert.equal(
    buildGiftCardExceptionListPath({ page: 1, limit: 25 }),
    '/v1/admin/gift-card-orders/exceptions?page=1&limit=25'
  );
});

test('validators and server transforms agree on the issued payload', () => {
  const validation = validateGiftCardIssueInput({
    amountMinor: 2500,
    currency: 'USD',
    code: 'gift-1',
    recipientEmail: 'ADA@Example.TEST',
  });

  assert.equal(validation.valid, true);
  assert.deepEqual(validation.value, {
    amountMinor: 2500,
    currency: 'USD',
    code: 'GIFT-1',
    recipientEmail: 'ada@example.test',
  });
});
