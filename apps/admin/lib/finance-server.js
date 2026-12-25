// Server-side finance operations for the admin BFF routes.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  expandFinanceDateFilter,
  isObjectId,
  validateLedgerListQuery,
  validatePaymentListQuery,
  validatePayoutAccountListQuery,
  validatePayoutAccountOnboardingInput,
  validatePayoutCreateInput,
  validatePayoutListQuery,
  validatePayoutMarkPaidInput,
  validatePayoutFailInput,
  validateRefundCompletionInput,
  validateRefundCreateInput,
  validateRefundListQuery,
} from './finance.js';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function paged(pageData, fallback, key) {
  if (!pageData || !Array.isArray(pageData.results)) {
    throw new AdminBffError(
      'The API returned an unexpected finance list response.',
      502
    );
  }

  return {
    [key]: pageData.results,
    page: Number(pageData.page) || fallback.page,
    limit: Number(pageData.limit) || fallback.limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

function entity(data, key) {
  const value = data?.[key];

  if (!value || typeof value !== 'object') {
    throw new AdminBffError(
      'The API returned an unexpected finance response.',
      502
    );
  }

  return value;
}

function appendDateFilters(params, value) {
  if (value.from) {
    params.set('from', expandFinanceDateFilter(value.from, 'start'));
  }
  if (value.to) {
    params.set('to', expandFinanceDateFilter(value.to, 'end'));
  }
}

async function enrichPaymentUsers(session, payments) {
  const ids = new Set();

  for (const payment of payments) {
    if (payment?.user && typeof payment.user === 'string') {
      ids.add(payment.user);
    }
  }

  if (ids.size === 0) return payments;

  const users = new Map();

  await Promise.all(
    [...ids].map(async (id) => {
      if (!isObjectId(id)) return;

      try {
        const data = await callAdminApi(session, `/v1/users/${id}`);
        if (data?.user) {
          users.set(id, {
            id: data.user.id,
            username: data.user.username,
            email: data.user.email,
          });
        }
      } catch (error) {
        if (error?.status === 401) throw error;
      }
    })
  );

  return payments.map((payment) => {
    const userId = typeof payment?.user === 'string' ? payment.user : '';
    const user = userId ? users.get(userId) : null;
    return user ? { ...payment, user } : payment;
  });
}

async function enrichAccountUser(session, account) {
  if (!account || typeof account !== 'object') return account;
  if (account.user && typeof account.user === 'object') return account;
  if (!account.user || !isObjectId(account.user)) return account;

  try {
    const data = await callAdminApi(
      session,
      `/v1/users/${account.user}`
    );
    return data?.user ? { ...account, user: data.user } : account;
  } catch (error) {
    if (error?.status === 401) throw error;
    return account;
  }
}

export async function listAdminPayments(session, input = {}) {
  const validation = validatePaymentListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const {
    status,
    provider,
    booking,
    user,
    sortBy,
    page,
    limit,
  } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
  });

  if (status) params.set('status', status);
  if (provider) params.set('provider', provider);
  if (booking) params.set('booking', booking);
  if (user) params.set('user', user);
  appendDateFilters(params, validation.value);

  const data = await callAdminApi(
    session,
    `/v1/payments?${params.toString()}`
  );
  const result = paged(data?.payments, { page, limit }, 'payments');
  result.payments = await enrichPaymentUsers(session, result.payments);
  return result;
}

export async function getAdminPayment(session, paymentId) {
  if (!isObjectId(paymentId)) {
    throw new AdminBffError('Invalid payment id', 400);
  }

  const data = await callAdminApi(session, `/v1/payments/${paymentId}`);
  const payment = entity(data, 'payment');
  const [enriched] = await enrichPaymentUsers(session, [payment]);
  return enriched;
}

export async function runAdminPaymentAction(
  session,
  paymentId,
  action
) {
  if (!isObjectId(paymentId)) {
    throw new AdminBffError('Invalid payment id', 400);
  }

  if (!['sync', 'cancel', 'capture'].includes(action)) {
    throw new AdminBffError('Unknown payment action', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/payments/${paymentId}/${action}`,
    { method: 'POST' }
  );

  return entity(data, 'payment');
}

export async function listAdminPaymentRefunds(
  session,
  paymentId,
  input = {}
) {
  if (!isObjectId(paymentId)) {
    throw new AdminBffError('Invalid payment id', 400);
  }

  const validation = validateRefundListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { status, type, sortBy, page, limit } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
  });

  if (status) params.set('status', status);
  if (type) params.set('type', type);

  const data = await callAdminApi(
    session,
    `/v1/payments/${paymentId}/refunds?${params.toString()}`
  );
  return paged(data?.refunds, { page, limit }, 'refunds');
}

export async function createAdminPaymentRefund(
  session,
  paymentId,
  input = {}
) {
  if (!isObjectId(paymentId)) {
    throw new AdminBffError('Invalid payment id', 400);
  }

  const validation = validateRefundCreateInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `/v1/payments/${paymentId}/refund`,
    {
      method: 'POST',
      body: validation.value,
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return entity(data, 'refund');
}

export async function completeAdminRefund(session, refundId, input = {}) {
  if (!isObjectId(refundId)) {
    throw new AdminBffError('Invalid refund id', 400);
  }

  const validation = validateRefundCompletionInput(input);

  if (!validation.valid) {
    throw new AdminBffError(
      Object.values(validation.errors)[0],
      400,
      'VALIDATION_ERROR',
      validation.errors
    );
  }

  const data = await callAdminApi(
    session,
    `/v1/refunds/${refundId}/complete`,
    { method: 'POST', body: validation.value }
  );

  return entity(data, 'refund');
}

export async function listAdminLedger(session, input = {}) {
  const validation = validateLedgerListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { type, currency, direction, sortBy, page, limit } =
    validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
  });

  if (type) params.set('type', type);
  if (currency) params.set('currency', currency);
  if (direction) params.set('direction', direction);
  appendDateFilters(params, validation.value);

  const data = await callAdminApi(
    session,
    `/v1/payments/ledger?${params.toString()}`
  );
  const ledger = data?.ledger;

  if (!ledger || !Array.isArray(ledger.results)) {
    throw new AdminBffError(
      'The API returned an unexpected ledger response.',
      502
    );
  }

  return {
    entries: ledger.results,
    page: Number(ledger.page) || page,
    limit: Number(ledger.limit) || limit,
    totalPages: Math.max(0, Number(ledger.totalPages) || 0),
    totalResults: Math.max(0, Number(ledger.totalResults) || 0),
    totals: Array.isArray(ledger.totals) ? ledger.totals : [],
  };
}

export async function listAdminPayouts(session, input = {}) {
  const validation = validatePayoutListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const {
    status,
    provider,
    currency,
    recipient,
    sortBy,
    page,
    limit,
  } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
  });

  if (status) params.set('status', status);
  if (provider) params.set('provider', provider);
  if (currency) params.set('currency', currency);
  if (recipient) params.set('recipient', recipient);
  appendDateFilters(params, validation.value);

  const data = await callAdminApi(
    session,
    `/v1/payouts?${params.toString()}`
  );
  return paged(data?.payouts, { page, limit }, 'payouts');
}

export async function getAdminPayout(session, payoutId) {
  if (!isObjectId(payoutId)) {
    throw new AdminBffError('Invalid payout id', 400);
  }

  const data = await callAdminApi(session, `/v1/payouts/${payoutId}`);
  return entity(data, 'payout');
}

export async function createAdminPayout(session, input = {}) {
  const validation = validatePayoutCreateInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, '/v1/payouts', {
    method: 'POST',
    body: validation.value,
    headers: { 'Idempotency-Key': randomUUID() },
  });

  return entity(data, 'payout');
}

export async function runAdminPayoutAction(
  session,
  payoutId,
  action,
  input = {}
) {
  if (!isObjectId(payoutId)) {
    throw new AdminBffError('Invalid payout id', 400);
  }

  if (!['mark-paid', 'fail'].includes(action)) {
    throw new AdminBffError('Unknown payout action', 400);
  }

  const validation =
    action === 'mark-paid'
      ? validatePayoutMarkPaidInput(input)
      : validatePayoutFailInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    `/v1/payouts/${payoutId}/${action}`,
    { method: 'POST', body: validation.value }
  );

  return entity(data, 'payout');
}

export async function listAdminPayoutAccounts(session, input = {}) {
  const validation = validatePayoutAccountListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { status, provider, user, sortBy, page, limit } =
    validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
  });

  if (status) params.set('status', status);
  if (provider) params.set('provider', provider);
  if (user) params.set('user', user);

  const data = await callAdminApi(
    session,
    `/v1/payout-accounts?${params.toString()}`
  );
  return paged(data?.accounts, { page, limit }, 'accounts');
}

export async function getAdminPayoutAccount(session, accountId) {
  if (!isObjectId(accountId)) {
    throw new AdminBffError('Invalid payout account id', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/payout-accounts/${accountId}`
  );
  return enrichAccountUser(session, entity(data, 'account'));
}

export async function startAdminPayoutOnboarding(
  session,
  input = {}
) {
  const validation = validatePayoutAccountOnboardingInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(
    session,
    '/v1/payout-accounts/onboarding',
    {
      method: 'POST',
      body: validation.value,
    }
  );

  return {
    account: entity(data, 'account'),
    onboardingUrl:
      typeof data?.onboardingUrl === 'string' ? data.onboardingUrl : '',
    expiresAt: data?.expiresAt || null,
  };
}

export async function createAdminPayoutOnboardingLink(
  session,
  accountId
) {
  if (!isObjectId(accountId)) {
    throw new AdminBffError('Invalid payout account id', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/payout-accounts/${accountId}/onboarding-link`,
    { method: 'POST' }
  );

  return {
    account: entity(data, 'account'),
    onboardingUrl:
      typeof data?.onboardingUrl === 'string' ? data.onboardingUrl : '',
    expiresAt: data?.expiresAt || null,
  };
}

export async function syncAdminPayoutAccount(session, accountId) {
  if (!isObjectId(accountId)) {
    throw new AdminBffError('Invalid payout account id', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/payout-accounts/${accountId}/sync`,
    { method: 'POST' }
  );

  return enrichAccountUser(session, entity(data, 'account'));
}
