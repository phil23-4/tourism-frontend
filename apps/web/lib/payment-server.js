// Server-only payment operations for the traveller checkout BFF routes.

import { randomUUID } from 'node:crypto';
import { isObjectId } from './ids.js';
import { getBooking } from './booking-server.js';

function paymentError(status, message, errorCode) {
  const error = new Error(message);
  error.status = status;
  if (errorCode) error.errorCode = errorCode;
  return error;
}

function normalizePayment(payment) {
  if (!payment || typeof payment !== 'object') return payment;

  const result = { ...payment };

  if (!result.id && result._id) result.id = String(result._id);
  delete result._id;

  // The top-level API document already uses `id`; populated docs nested in
  // list responses can still carry `_id`. Keep the checkout fields intact.
  if (result.booking && typeof result.booking === 'object' && result.booking._id) {
    result.booking = {
      ...result.booking,
      id: result.booking.id || String(result.booking._id),
    };
  }

  return result;
}

function paymentFromResult(result) {
  const data = result?.data;

  if (!data?.payment || typeof data.payment !== 'object' || !data.payment.id) {
    throw paymentError(
      502,
      'The API returned an unexpected payment response'
    );
  }

  return normalizePayment(data.payment);
}

export async function listBookingPayments(session, bookingId) {
  if (!isObjectId(bookingId)) {
    throw paymentError(400, 'Invalid booking id');
  }

  const result = await session.request(
    `/v1/payments?booking=${bookingId}&sortBy=createdAt:desc&limit=10`
  );

  if (!result.ok) {
    throw paymentError(401, 'Please sign in again.', result.errorCode);
  }

  const page = result.data?.payments;

  if (!page || !Array.isArray(page.results)) {
    throw paymentError(
      502,
      'The API returned an unexpected payment list response'
    );
  }

  return {
    payments: page.results.map(normalizePayment),
    page: Number(page.page) || 1,
    limit: Number(page.limit) || 10,
    totalPages: Math.max(0, Number(page.totalPages) || 0),
    totalResults: Math.max(0, Number(page.totalResults) || 0),
  };
}

export async function createBookingPayment(
  session,
  input,
  actor,
  idempotencyKey
) {
  if (!isObjectId(input?.booking)) {
    throw paymentError(400, 'Invalid booking id');
  }

  // The API also enforces ownership; check it here so the BFF keeps the same
  // guarantee as the other traveller booking routes.
  await getBooking(session, input.booking, actor);

  const body = {
    booking: input.booking,
    provider: input.provider,
  };
  if (input.method) body.method = input.method;
  if (input.phone) body.phone = input.phone;
  if (input.returnUrl) body.returnUrl = input.returnUrl;

  const result = await session.request('/v1/payments', {
    method: 'POST',
    body,
    headers: { 'Idempotency-Key': idempotencyKey || randomUUID() },
  });

  if (!result.ok) {
    throw paymentError(401, 'Please sign in again.', result.errorCode);
  }

  const payment = paymentFromResult(result);

  return {
    payment,
    ...(typeof result.data?.clientSecret === 'string' && result.data.clientSecret
      ? { clientSecret: result.data.clientSecret }
      : {}),
  };
}

export async function getBookingPayment(session, paymentId) {
  if (!isObjectId(paymentId)) {
    throw paymentError(400, 'Invalid payment id');
  }

  const result = await session.request(`/v1/payments/${paymentId}`);

  if (!result.ok) {
    throw paymentError(401, 'Please sign in again.', result.errorCode);
  }

  return paymentFromResult(result);
}

export async function syncBookingPayment(session, paymentId) {
  if (!isObjectId(paymentId)) {
    throw paymentError(400, 'Invalid payment id');
  }

  const result = await session.request(`/v1/payments/${paymentId}/sync`, {
    method: 'POST',
  });

  if (!result.ok) {
    throw paymentError(401, 'Please sign in again.', result.errorCode);
  }

  return paymentFromResult(result);
}

export async function cancelBookingPayment(session, paymentId) {
  if (!isObjectId(paymentId)) {
    throw paymentError(400, 'Invalid payment id');
  }

  const result = await session.request(`/v1/payments/${paymentId}/cancel`, {
    method: 'POST',
  });

  if (!result.ok) {
    throw paymentError(401, 'Please sign in again.', result.errorCode);
  }

  return paymentFromResult(result);
}
