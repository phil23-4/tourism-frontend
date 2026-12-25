import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  completeAdminRefund,
  createAdminPaymentRefund,
  createAdminPayout,
  createAdminPayoutOnboardingLink,
  getAdminPayment,
  getAdminPayout,
  getAdminPayoutAccount,
  listAdminLedger,
  listAdminPaymentRefunds,
  listAdminPayments,
  listAdminPayoutAccounts,
  listAdminPayouts,
  runAdminPaymentAction,
  runAdminPayoutAction,
  startAdminPayoutOnboarding,
  syncAdminPayoutAccount,
} from '../../lib/finance-server.js';

const PAYMENT_ID = 'a'.repeat(24);
const REFUND_ID = 'b'.repeat(24);
const PAYOUT_ID = 'c'.repeat(24);
const ACCOUNT_ID = 'd'.repeat(24);
const USER_ID = 'e'.repeat(24);

const PAYMENT = {
  id: PAYMENT_ID,
  reference: 'PAY-1',
  user: USER_ID,
  booking: { id: 'f'.repeat(24), status: 'confirmed' },
  provider: 'stripe',
  method: 'card',
  currency: 'USD',
  amountMinor: 10000,
  status: 'succeeded',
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

test('listAdminPayments maps filters, expands dates and enriches users', async () => {
  const session = createSession((path) => {
    if (path.startsWith('/v1/payments?')) {
      return json({
        payments: {
          results: [PAYMENT],
          page: 2,
          limit: 10,
          totalPages: 3,
          totalResults: 21,
        },
      });
    }
    if (path === `/v1/users/${USER_ID}`) {
      return json({
        user: { id: USER_ID, username: 'Tendai', email: 't@example.com' },
      });
    }
    throw new Error(`Unexpected request: ${path}`);
  });

  const result = await listAdminPayments(session, {
    status: 'succeeded',
    provider: 'stripe',
    user: USER_ID,
    from: '2026-12-01',
    to: '2026-12-31',
    sortBy: 'amountMinor:desc',
    page: '2',
    limit: '10',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/payments');
  assert.equal(url.searchParams.get('status'), 'succeeded');
  assert.equal(url.searchParams.get('provider'), 'stripe');
  assert.equal(url.searchParams.get('user'), USER_ID);
  assert.equal(url.searchParams.get('from'), '2026-12-01T00:00:00.000Z');
  assert.equal(url.searchParams.get('to'), '2026-12-31T23:59:59.999Z');
  assert.equal(url.searchParams.get('sortBy'), 'amountMinor:desc');
  assert.equal(result.page, 2);
  assert.equal(result.totalPages, 3);
  assert.equal(result.payments[0].user.username, 'Tendai');
});

test('payment detail and actions map API responses', async () => {
  const detail = createSession((path) => {
    assert.equal(path, `/v1/payments/${PAYMENT_ID}`);
    return json({ payment: PAYMENT });
  });
  const payment = await getAdminPayment(detail, PAYMENT_ID);
  assert.equal(payment.id, PAYMENT_ID);

  for (const action of ['sync', 'cancel', 'capture']) {
    const actionSession = createSession((path, options) => {
      assert.equal(path, `/v1/payments/${PAYMENT_ID}/${action}`);
      assert.equal(options.method, 'POST');
      return json({
        payment: { ...PAYMENT, status: action === 'capture' ? 'succeeded' : 'processing' },
      });
    });
    const updated = await runAdminPaymentAction(
      actionSession,
      PAYMENT_ID,
      action
    );
    assert.ok(updated.id);
  }

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => runAdminPaymentAction(invalid, PAYMENT_ID, 'refund'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => getAdminPayment(invalid, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
});

test('refund listing, creation and completion map endpoints and idempotency', async () => {
  const list = createSession((path) => {
    if (path.startsWith(`/v1/payments/${PAYMENT_ID}/refunds?`)) {
      return json({
        refunds: {
          results: [{ id: REFUND_ID, status: 'pending' }],
          page: 1,
          limit: 10,
          totalPages: 1,
          totalResults: 1,
        },
      });
    }
    throw new Error(`Unexpected request: ${path}`);
  });
  const refunds = await listAdminPaymentRefunds(list, PAYMENT_ID, {
    status: 'pending',
    type: 'operator',
    sortBy: 'createdAt:desc',
  });
  const url = new URL(list.calls[0].path, 'http://localhost');
  assert.equal(url.searchParams.get('status'), 'pending');
  assert.equal(url.searchParams.get('type'), 'operator');
  assert.equal(refunds.refunds.length, 1);

  const create = createSession((path, options) => {
    assert.equal(path, `/v1/payments/${PAYMENT_ID}/refund`);
    assert.equal(options.method, 'POST');
    assert.ok(options.headers['Idempotency-Key']);
    assert.deepEqual(options.body, {
      amountMinor: 1200,
      reason: 'Goodwill',
      overridePolicy: true,
    });
    return json({ refund: { id: REFUND_ID, status: 'pending' } });
  });
  const refund = await createAdminPaymentRefund(create, PAYMENT_ID, {
    amountMinor: 1200,
    reason: 'Goodwill',
    overridePolicy: true,
  });
  assert.equal(refund.id, REFUND_ID);

  const complete = createSession((path, options) => {
    assert.equal(path, `/v1/refunds/${REFUND_ID}/complete`);
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, { evidenceReference: 'BANK-REF-123' });
    return json({ refund: { id: REFUND_ID, status: 'succeeded' } });
  });
  const completed = await completeAdminRefund(complete, REFUND_ID, {
    evidenceReference: ' BANK-REF-123 ',
  });
  assert.equal(completed.status, 'succeeded');

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => createAdminPaymentRefund(invalid, PAYMENT_ID, { amountMinor: 0 }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);

  const missingEvidence = createSession(() => json({}));
  await assert.rejects(
    () => completeAdminRefund(missingEvidence, REFUND_ID),
    (error) =>
      error instanceof AdminBffError &&
      error.status === 400 &&
      Boolean(error.errors?.evidenceReference)
  );
  assert.equal(missingEvidence.calls.length, 0);
});

test('ledger mapping keeps totals and pagination', async () => {
  const session = createSession((path) => {
    if (path.startsWith('/v1/payments/ledger?')) {
      return json({
        ledger: {
          results: [{ id: 'entry-1', type: 'charge', direction: 'in', amountMinor: 100 }],
          page: 1,
          limit: 10,
          totalPages: 2,
          totalResults: 11,
          totals: [
            {
              currency: 'USD',
              chargesMinor: 100,
              refundsMinor: 0,
              payoutsMinor: 0,
              adjustmentsInMinor: 0,
              adjustmentsOutMinor: 0,
              netMinor: 100,
            },
          ],
        },
      });
    }
    throw new Error(`Unexpected request: ${path}`);
  });

  const result = await listAdminLedger(session, {
    type: 'charge',
    currency: 'USD',
    direction: 'in',
    from: '2026-12-01',
    sortBy: 'amountMinor:asc',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/payments/ledger');
  assert.equal(url.searchParams.get('type'), 'charge');
  assert.equal(url.searchParams.get('currency'), 'USD');
  assert.equal(url.searchParams.get('direction'), 'in');
  assert.equal(url.searchParams.get('from'), '2026-12-01T00:00:00.000Z');
  assert.equal(result.entries.length, 1);
  assert.equal(result.totals[0].netMinor, 100);
  assert.equal(result.totalPages, 2);
});

test('payout list, detail, creation and settlement actions map endpoints', async () => {
  const payout = {
    id: PAYOUT_ID,
    reference: 'PO-1',
    recipient: { id: USER_ID, username: 'Guide' },
    amountMinor: 5000,
    currency: 'USD',
    provider: 'manual',
    status: 'pending',
  };
  const list = createSession((path) => {
    if (path.startsWith('/v1/payouts?')) {
      return json({
        payouts: {
          results: [payout],
          page: 1,
          limit: 10,
          totalPages: 1,
          totalResults: 1,
        },
      });
    }
    throw new Error(`Unexpected request: ${path}`);
  });
  const result = await listAdminPayouts(list, {
    status: 'pending',
    provider: 'manual',
    currency: 'USD',
    recipient: USER_ID,
  });
  assert.equal(result.payouts.length, 1);

  const detail = createSession(() => {
    return json({ payout });
  });
  assert.equal((await getAdminPayout(detail, PAYOUT_ID)).id, PAYOUT_ID);

  const create = createSession((path, options) => {
    assert.equal(path, '/v1/payouts');
    assert.equal(options.method, 'POST');
    assert.ok(options.headers['Idempotency-Key']);
    assert.equal(options.body.amountMinor, 5000);
    return json({ payout });
  });
  assert.equal(
    (
      await createAdminPayout(create, {
        recipient: USER_ID,
        amountMinor: 5000,
        currency: 'USD',
        provider: 'manual',
      })
    ).id,
    PAYOUT_ID
  );

  for (const action of ['mark-paid', 'fail']) {
    const actionSession = createSession((path, options) => {
      assert.equal(path, `/v1/payouts/${PAYOUT_ID}/${action}`);
      assert.equal(options.method, 'POST');
      return json({
        payout: { ...payout, status: action === 'mark-paid' ? 'paid' : 'failed' },
      });
    });
    const updated = await runAdminPayoutAction(
      actionSession,
      PAYOUT_ID,
      action,
      action === 'mark-paid' ? { reference: 'BANK-1' } : { reason: 'Rejected' }
    );
    assert.ok(updated.status);
  }

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => runAdminPayoutAction(invalid, PAYOUT_ID, 'other'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
});

test('payout account operations enrich users and return onboarding links', async () => {
  const account = {
    id: ACCOUNT_ID,
    user: USER_ID,
    provider: 'stripe_connect',
    status: 'pending',
  };
  const list = createSession((path) => {
    if (path.startsWith('/v1/payout-accounts?')) {
      return json({
        accounts: {
          results: [{ ...account, user: { id: USER_ID, username: 'Guide' } }],
          page: 1,
          limit: 10,
          totalPages: 1,
          totalResults: 1,
        },
      });
    }
    throw new Error(`Unexpected request: ${path}`);
  });
  const result = await listAdminPayoutAccounts(list, {
    status: 'pending',
    provider: 'stripe_connect',
    user: USER_ID,
  });
  assert.equal(result.accounts.length, 1);

  const detail = createSession((path) => {
    if (path === `/v1/payout-accounts/${ACCOUNT_ID}`) {
      return json({ account });
    }
    if (path === `/v1/users/${USER_ID}`) {
      return json({
        user: { id: USER_ID, username: 'Guide', email: 'guide@example.com' },
      });
    }
    throw new Error(`Unexpected request: ${path}`);
  });
  const fetched = await getAdminPayoutAccount(detail, ACCOUNT_ID);
  assert.equal(fetched.user.username, 'Guide');

  const onboarding = createSession((path, options) => {
    assert.equal(path, '/v1/payout-accounts/onboarding');
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, { user: USER_ID });
    return json({
      account,
      onboardingUrl: 'https://connect.stripe.com/setup/abc',
      expiresAt: '2026-12-18T12:00:00.000Z',
    });
  });
  const started = await startAdminPayoutOnboarding(onboarding, {
    user: USER_ID,
  });
  assert.match(started.onboardingUrl, /connect\.stripe\.com/);

  const link = createSession((path, options) => {
    assert.equal(path, `/v1/payout-accounts/${ACCOUNT_ID}/onboarding-link`);
    assert.equal(options.method, 'POST');
    return json({
      account,
      onboardingUrl: 'https://connect.stripe.com/setup/def',
      expiresAt: '2026-12-18T12:00:00.000Z',
    });
  });
  assert.match(
    (await createAdminPayoutOnboardingLink(link, ACCOUNT_ID)).onboardingUrl,
    /connect\.stripe\.com/
  );

  const sync = createSession((path, options) => {
    if (path === `/v1/payout-accounts/${ACCOUNT_ID}/sync`) {
      assert.equal(options.method, 'POST');
      return json({ account: { ...account, status: 'active' } });
    }
    if (path === `/v1/users/${USER_ID}`) {
      return json({ user: { id: USER_ID, username: 'Guide' } });
    }
    throw new Error(`Unexpected request: ${path}`);
  });
  assert.equal((await syncAdminPayoutAccount(sync, ACCOUNT_ID)).status, 'active');

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => getAdminPayoutAccount(invalid, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => startAdminPayoutOnboarding(invalid, { user: 'nope' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
});
