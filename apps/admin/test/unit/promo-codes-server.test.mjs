import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  createAdminPromoCode,
  deactivateAdminPromoCode,
  getAdminPromoCode,
  listAdminPromoCodes,
  updateAdminPromoCode,
} from '../../lib/promo-codes-server.js';

const PROMO_ID = 'c'.repeat(24);
const TOUR_ID = 'a'.repeat(24);
const TOUR_ID_2 = 'b'.repeat(24);

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const PROMO = {
  id: PROMO_ID,
  code: 'SAVE10',
  description: 'Ten percent off',
  discountType: 'percentage',
  value: 10,
  currency: 'USD',
  minSpendMinor: 0,
  maxDiscountMinor: null,
  usageLimit: null,
  perUserLimit: 2,
  firstBookingOnly: false,
  validFrom: null,
  validUntil: null,
  appliesToTours: [],
  active: true,
  usedCount: 3,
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

function envelope(data) {
  return { ok: true, data: { status: 'success', ...data } };
}

function validForm(overrides = {}) {
  return {
    code: 'summer_10',
    description: 'Summer sale',
    discountType: 'percentage',
    value: '10',
    currency: 'USD',
    minSpendMinor: '5000',
    maxDiscountMinor: '2000',
    usageLimit: '100',
    perUserLimit: '2',
    firstBookingOnly: true,
    validFrom: '2026-12-01T10:00',
    validUntil: '2026-12-31T10:00',
    appliesToTours: `${TOUR_ID}, ${TOUR_ID_2}`,
    active: true,
    ...overrides,
  };
}

test('listAdminPromoCodes validates filters before calling the API and maps the envelope', async () => {
  const session = createSession((path) => {
    assert.ok(path.startsWith('/v1/admin/promo-codes?'));
    return envelope({
      promoCodes: {
        results: [
          PROMO,
          {
            _id: TOUR_ID,
            code: 'legacy5',
            discountType: 'fixed',
            value: 500,
            currency: 'ZiG',
            active: false,
          },
        ],
        page: '2',
        limit: '10',
        totalPages: '3',
        totalResults: '21',
      },
    });
  });

  const result = await listAdminPromoCodes(session, {
    active: 'true',
    code: 'save',
    currency: 'USD',
    page: '2',
    limit: '10',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/admin/promo-codes');
  assert.equal(url.searchParams.get('active'), 'true');
  assert.equal(url.searchParams.get('code'), 'save');
  assert.equal(url.searchParams.get('currency'), 'USD');
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');
  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);
  assert.equal(result.promoCodes.length, 2);
  assert.equal(result.promoCodes[0].id, PROMO_ID);
  assert.equal(result.promoCodes[0].code, 'SAVE10');
  assert.equal(result.promoCodes[0].usedCount, 3);
  assert.equal(result.promoCodes[1].id, TOUR_ID);
  assert.equal(result.promoCodes[1].code, 'LEGACY5');
  assert.equal(result.promoCodes[1].createdAt, null);

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => listAdminPromoCodes(invalid, { currency: 'EUR' }),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.currency);
      return true;
    }
  );
  assert.equal(invalid.calls.length, 0);
});

test('listAdminPromoCodes rejects missing or malformed success envelopes', async () => {
  const badPayloads = [
    null,
    {},
    { promoCodes: { results: [] } },
    { status: 'error', promoCodes: { results: [] } },
    { status: 'success' },
    { status: 'success', promoCodes: [] },
    { status: 'success', promoCodes: {} },
    { status: 'success', promoCodes: { results: 'nope' } },
    { status: 'success', promoCodes: { results: [null] } },
  ];

  for (const data of badPayloads) {
    const session = createSession(() => ({ ok: true, data }));

    await assert.rejects(
      () => listAdminPromoCodes(session, {}),
      (error) => error instanceof AdminBffError && error.status === 502
    );
  }
});

test('getAdminPromoCode validates the id and normalizes legacy entities', async () => {
  const session = createSession((path) => {
    assert.equal(path, `/v1/admin/promo-codes/${PROMO_ID}`);
    return envelope({
      promoCode: { ...PROMO, _id: PROMO_ID, id: undefined, createdAt: undefined },
    });
  });

  const promoCode = await getAdminPromoCode(session, PROMO_ID);

  assert.equal(promoCode.id, PROMO_ID);
  assert.equal(promoCode.code, 'SAVE10');
  assert.equal(promoCode.createdAt, null);
  assert.equal(promoCode.firstBookingOnly, false);

  for (const badId of ['nope', '', null, undefined, 'a'.repeat(25), 42]) {
    const unused = createSession(() => {
      throw new Error('should not be called');
    });

    await assert.rejects(
      () => getAdminPromoCode(unused, badId),
      (error) =>
        error instanceof AdminBffError &&
        error.status === 400 &&
        error.errorCode === 'VALIDATION_ERROR'
    );
    assert.equal(unused.calls.length, 0);
  }

  const missing = createSession(() => envelope({ promoCode: null }));
  await assert.rejects(
    () => getAdminPromoCode(missing, PROMO_ID),
    (error) => error instanceof AdminBffError && error.status === 502
  );

  const noStatus = createSession(() => ({ ok: true, data: { promoCode: PROMO } }));
  await assert.rejects(
    () => getAdminPromoCode(noStatus, PROMO_ID),
    (error) => error instanceof AdminBffError && error.status === 502
  );

  const apiError = Object.assign(
    new Error('Promotion code not found'),
    { status: 404, errorCode: 'PROMO_CODE_NOT_FOUND' }
  );
  const failing = createSession(() => {
    throw apiError;
  });
  await assert.rejects(
    () => getAdminPromoCode(failing, PROMO_ID),
    (error) => error === apiError
  );
});

test('createAdminPromoCode validates locally, attaches an idempotency key and posts the payload', async () => {
  const created = { ...PROMO, id: undefined, _id: PROMO_ID };
  const session = createSession((path, options) => {
    assert.equal(path, '/v1/admin/promo-codes');
    assert.equal(options.method, 'POST');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({ promoCode: created });
  });

  const promoCode = await createAdminPromoCode(session, validForm());
  const body = session.calls[0].options.body;

  assert.equal(promoCode.id, PROMO_ID);
  assert.equal(body.code, 'SUMMER_10');
  assert.equal(body.description, 'Summer sale');
  assert.equal(body.value, 10);
  assert.equal(body.minSpendMinor, 5000);
  assert.equal(body.maxDiscountMinor, 2000);
  assert.equal(body.usageLimit, 100);
  assert.equal(body.perUserLimit, 2);
  assert.equal(body.firstBookingOnly, true);
  assert.equal(body.active, true);
  assert.equal(body.validFrom, new Date('2026-12-01T10:00').toISOString());
  assert.equal(body.validUntil, new Date('2026-12-31T10:00').toISOString());
  assert.deepEqual(body.appliesToTours, [TOUR_ID, TOUR_ID_2]);
  assert.deepEqual(Object.keys(body).sort(), [
    'active',
    'appliesToTours',
    'code',
    'currency',
    'description',
    'discountType',
    'firstBookingOnly',
    'maxDiscountMinor',
    'minSpendMinor',
    'perUserLimit',
    'usageLimit',
    'validFrom',
    'validUntil',
    'value',
  ]);

  const invalid = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => createAdminPromoCode(invalid, validForm({ value: '101' })),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.value);
      return true;
    }
  );
  assert.equal(invalid.calls.length, 0);

  const missing = createSession(() => envelope({ promoCode: null }));
  await assert.rejects(
    () => createAdminPromoCode(missing, validForm()),
    (error) => error instanceof AdminBffError && error.status === 502
  );

  const keySession = createSession(() => envelope({ promoCode: PROMO }));
  await createAdminPromoCode(keySession, validForm());
  await createAdminPromoCode(keySession, validForm());
  assert.notEqual(
    keySession.calls[0].options.headers['Idempotency-Key'],
    keySession.calls[1].options.headers['Idempotency-Key']
  );
});

test('updateAdminPromoCode patches only validated fields with an idempotency key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/promo-codes/${PROMO_ID}`);
    assert.equal(options.method, 'PATCH');
    return envelope({ promoCode: { ...PROMO, active: false } });
  });

  const updated = await updateAdminPromoCode(session, PROMO_ID, { active: false });

  assert.equal(updated.active, false);
  assert.deepEqual(session.calls[0].options.body, { active: false });
  assert.match(session.calls[0].options.headers['Idempotency-Key'], UUID_PATTERN);

  const stripSession = createSession(() => envelope({ promoCode: PROMO }));
  await updateAdminPromoCode(stripSession, PROMO_ID, {
    code: 'NOT_ALLOWED',
    active: false,
  });
  assert.equal('code' in stripSession.calls[0].options.body, false);
  assert.deepEqual(stripSession.calls[0].options.body, { active: false });

  const invalidId = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => updateAdminPromoCode(invalidId, 'nope', { active: false }),
    (error) =>
      error instanceof AdminBffError &&
      error.status === 400 &&
      error.errorCode === 'VALIDATION_ERROR' &&
      Boolean(error.errors.promoCodeId)
  );
  assert.equal(invalidId.calls.length, 0);

  for (const input of [{}, { code: 'ONLYCODE' }, { value: '' }]) {
    const invalid = createSession(() => {
      throw new Error('should not be called');
    });
    await assert.rejects(
      () => updateAdminPromoCode(invalid, PROMO_ID, input),
      (error) => error instanceof AdminBffError && error.status === 400
    );
    assert.equal(invalid.calls.length, 0);
  }

  const fullSession = createSession(() => envelope({ promoCode: PROMO }));
  const form = validForm({ code: 'ignored', discountType: 'fixed', maxDiscountMinor: '' });
  await updateAdminPromoCode(fullSession, PROMO_ID, form);
  const fullBody = fullSession.calls[0].options.body;
  assert.equal('code' in fullBody, false);
  assert.equal(fullBody.discountType, 'fixed');
  assert.equal(fullBody.value, 10);
  assert.equal(fullBody.maxDiscountMinor, null);

  const missing = createSession(() => envelope({}));
  await assert.rejects(
    () => updateAdminPromoCode(missing, PROMO_ID, { active: false }),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('deactivateAdminPromoCode posts with an idempotency key and validates the id', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/promo-codes/${PROMO_ID}/deactivate`);
    assert.equal(options.method, 'POST');
    assert.equal(options.body, undefined);
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return envelope({ promoCode: { ...PROMO, active: false } });
  });

  const promoCode = await deactivateAdminPromoCode(session, PROMO_ID);

  assert.equal(promoCode.id, PROMO_ID);
  assert.equal(promoCode.active, false);

  const invalidId = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => deactivateAdminPromoCode(invalidId, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalidId.calls.length, 0);

  const missing = createSession(() => envelope({ promoCode: null }));
  await assert.rejects(
    () => deactivateAdminPromoCode(missing, PROMO_ID),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('state-changing promo wrappers preserve API errors and status codes', async () => {
  const duplicate = Object.assign(new Error('Promotion code already exists'), {
    status: 409,
    errorCode: 'PROMO_CODE_DUPLICATE',
  });
  const session = createSession(() => {
    throw duplicate;
  });

  await assert.rejects(
    () => createAdminPromoCode(session, validForm()),
    (error) => error === duplicate
  );

  const notFound = Object.assign(new Error('Promotion code not found'), {
    status: 404,
    errorCode: 'PROMO_CODE_NOT_FOUND',
  });
  const missingSession = createSession(() => {
    throw notFound;
  });

  await assert.rejects(
    () => updateAdminPromoCode(missingSession, PROMO_ID, { active: false }),
    (error) => error === notFound
  );
  await assert.rejects(
    () => deactivateAdminPromoCode(missingSession, PROMO_ID),
    (error) => error === notFound
  );
});
