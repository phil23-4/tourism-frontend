// Server-only booking helpers for the same-origin BFF routes.

import { randomUUID } from 'node:crypto';
import { apiRequest } from '@visit-zimbabwe/shared/api';
import { captureException } from './monitoring.js';
import { getId, isObjectId } from './ids.js';
import { validateBookingListQuery } from './bookings.js';
import { isBookingGiftCardRedemptionResponse } from './gift-card-redemption.js';

function bookingError(status, message, errorCode) {
  const error = new Error(message);
  error.status = status;
  if (errorCode) error.errorCode = errorCode;
  return error;
}

export async function resolveBookingActor(session) {
  if (session.user?.id) return session.user;

  const result = await session.request('/v1/users/me');

  if (!result.ok) {
    throw bookingError(401, 'Please sign in again.', result.errorCode);
  }

  const user = result.data?.user;
  if (!user?.id) {
    throw bookingError(502, 'The API returned an unexpected account response');
  }

  return user;
}

// The public client always scopes booking reads to the signed-in account. It
// does not expose the API's broader list access and never needs privileged state.
async function loadAllBookings(session, status) {
  const all = [];
  let page = 1;
  let totalPages = 1;
  let guard = 0;

  do {
    const params = new URLSearchParams({
      page: String(page),
      limit: '100',
    });
    if (status) params.set('status', status);

    const result = await session.request(`/v1/bookings?${params.toString()}`);

    if (!result.ok) throw bookingError(401, 'Please sign in again.');

    const pageData = result.data?.bookings;
    if (!pageData) {
      throw bookingError(502, 'The API returned an unexpected booking response');
    }

    all.push(...(pageData.results || []));
    totalPages = Math.max(1, Number(pageData.totalPages) || 1);
    page += 1;
    guard += 1;
  } while (page <= totalPages && guard < 100);

  return all;
}

export async function loadBookingsPage(session, actor, input = {}) {
  const query = validateBookingListQuery(input);

  if (!query.valid) {
    throw bookingError(400, Object.values(query.errors)[0]);
  }

  const all = await loadAllBookings(session, query.value.status);
  const own = all.filter((booking) => getId(booking.user) === actor.id);
  const totalResults = own.length;
  const totalPages =
    totalResults === 0 ? 0 : Math.ceil(totalResults / query.value.limit);
  const start = (query.value.page - 1) * query.value.limit;

  return {
    bookings: own.slice(start, start + query.value.limit),
    page: query.value.page,
    limit: query.value.limit,
    totalPages,
    totalResults,
  };
}

export async function getBooking(session, bookingId, actor) {
  if (!isObjectId(bookingId)) {
    throw bookingError(400, 'Invalid booking id');
  }

  const result = await session.request(`/v1/bookings/${bookingId}`);

  if (!result.ok) {
    throw bookingError(401, 'Please sign in again.', result.errorCode);
  }
  if (!result.data?.booking) {
    throw bookingError(404, 'Booking not found');
  }

  const booking = result.data.booking;

  if (!actor?.id || getId(booking.user) !== actor.id) {
    throw bookingError(404, 'Booking not found');
  }

  return booking;
}

export async function createBooking(session, payload) {
  const result = await session.request('/v1/bookings', {
    method: 'POST',
    body: payload,
    headers: { 'Idempotency-Key': randomUUID() },
  });

  if (!result.ok) throw bookingError(401, 'Please sign in again.');
  if (!result.data?.booking) {
    throw bookingError(502, 'The API returned an unexpected booking response');
  }

  return result.data.booking;
}

export async function cancelBooking(session, bookingId, reason, actor) {
  if (!isObjectId(bookingId)) {
    throw bookingError(400, 'Invalid booking id');
  }

  await getBooking(session, bookingId, actor);

  const result = await session.request(`/v1/bookings/${bookingId}/cancel`, {
    method: 'POST',
    body: reason ? { reason } : {},
  });

  if (!result.ok) throw bookingError(401, 'Please sign in again.');
  if (!result.data?.booking) {
    throw bookingError(502, 'The API returned an unexpected booking response');
  }

  return result.data.booking;
}

export async function redeemBookingGiftCard(
  session,
  bookingId,
  { code, idempotencyKey } = {},
  actor
) {
  if (!isObjectId(bookingId)) {
    throw bookingError(400, 'Invalid booking id');
  }

  // Confirm the signed-in account owns the booking before the write call. The
  // API repeats this check; doing it here keeps the BFF's ownership guarantee.
  await getBooking(session, bookingId, actor);

  const result = await session.request(`/v1/bookings/${bookingId}/gift-cards`, {
    method: 'POST',
    body: { code },
    headers: { 'Idempotency-Key': idempotencyKey || randomUUID() },
  });

  if (!result.ok) {
    throw bookingError(401, 'Please sign in again.', result.errorCode);
  }

  if (!isBookingGiftCardRedemptionResponse(result.data, bookingId)) {
    throw bookingError(502, 'The API returned an unexpected gift card response');
  }

  return {
    booking: result.data.booking,
    giftCard: result.data.giftCard,
    transaction: result.data.transaction,
  };
}

export async function getBookingPaymentSchedule(session, bookingId) {
  if (!isObjectId(bookingId)) {
    throw bookingError(400, 'Invalid booking id');
  }

  let result;

  try {
    result = await session.request(
      `/v1/bookings/${bookingId}/payment-schedule`
    );
  } catch (error) {
    // No schedule is a normal read-only state for a booking; the page should
    // still render its price breakdown.
    if (error?.errorCode === 'DEPOSIT_SCHEDULE_NOT_FOUND') return null;
    throw error;
  }

  if (!result.ok) {
    throw bookingError(401, 'Please sign in again.', result.errorCode);
  }

  if (!result.data?.schedule || typeof result.data.schedule !== 'object') {
    throw bookingError(
      502,
      'The API returned an unexpected payment schedule response'
    );
  }

  return result.data.schedule;
}

export async function createBookingPaymentSchedule(
  session,
  bookingId,
  input = {},
  actor,
  idempotencyKey
) {
  if (!isObjectId(bookingId)) {
    throw bookingError(400, 'Invalid booking id');
  }

  // Ownership is checked here as well as by the API route, matching the other
  // traveller booking writes.
  await getBooking(session, bookingId, actor);

  const result = await session.request(
    `/v1/bookings/${bookingId}/payment-schedule`,
    {
      method: 'POST',
      body: {
        depositPercentage: input.depositPercentage,
        ...(input.balanceDueAt ? { balanceDueAt: input.balanceDueAt } : {}),
      },
      headers: { 'Idempotency-Key': idempotencyKey || randomUUID() },
    }
  );

  if (!result.ok) {
    throw bookingError(401, 'Please sign in again.', result.errorCode);
  }

  if (!result.data?.schedule || typeof result.data.schedule !== 'object') {
    throw bookingError(
      502,
      'The API returned an unexpected payment schedule response'
    );
  }

  return result.data.schedule;
}

export async function getBookingAvailability(tourId) {
  if (!isObjectId(tourId)) {
    throw bookingError(400, 'Invalid tour id');
  }

  const result = await apiRequest(`/v1/bookings/availability/${tourId}`);
  const availability = result?.availability;

  if (!Array.isArray(availability)) {
    throw bookingError(502, 'The API returned an unexpected availability response');
  }

  return availability;
}

export function sendBookingError(
  res,
  error,
  fallback = 'We could not complete that booking request. Please try again.'
) {
  const status = Number.isInteger(error?.status) ? error.status : 0;
  const message = typeof error?.message === 'string' ? error.message : '';
  const errorCode = error?.errorCode || undefined;

  if (status === 400) {
    return res.status(400).json({
      ok: false,
      message: message || 'Check your booking details and try again.',
      ...(errorCode ? { errorCode } : {}),
    });
  }

  if (status === 401) {
    return res.status(401).json({
      ok: false,
      message: 'Please sign in again.',
      ...(errorCode ? { errorCode } : {}),
    });
  }

  if (status === 403) {
    return res.status(403).json({
      ok: false,
      message: message || 'You do not have permission to do that.',
      ...(errorCode ? { errorCode } : {}),
    });
  }

  if (status === 404) {
    return res.status(404).json({
      ok: false,
      message: message || 'We could not find that booking.',
      ...(errorCode ? { errorCode } : {}),
    });
  }

  if (status === 409) {
    return res.status(409).json({
      ok: false,
      message: message || 'That booking could not be completed because of a conflict.',
      ...(errorCode ? { errorCode } : {}),
    });
  }

  if (status === 429) {
    return res.status(429).json({
      ok: false,
      message: 'Too many booking attempts. Please try again shortly.',
    });
  }

  if (status === 503) {
    return res.status(503).json({
      ok: false,
      message: message || 'That payment provider is temporarily unavailable.',
      ...(errorCode ? { errorCode } : {}),
    });
  }

  captureException(error, { route: 'bookings' });

  return res.status(502).json({ ok: false, message: fallback });
}
