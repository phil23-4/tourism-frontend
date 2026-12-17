// Server-side booking operations for the admin BFF routes.

import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  BOOKING_ACTIONS,
  expandBookingDateFilter,
  isBookingId,
  validateBookingListQuery,
  validateCancellationReason,
} from './bookings.js';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

async function enrichBookingUsers(session, bookings) {
  const ids = new Set();

  for (const booking of bookings) {
    if (booking?.user && typeof booking.user === 'string') {
      ids.add(booking.user);
    }
  }

  if (ids.size === 0) return bookings;

  const users = new Map();

  await Promise.all(
    [...ids].map(async (id) => {
      if (!isBookingId(id)) return;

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
        // A missing user (404) or a temporary lookup failure should not make
        // the whole booking queue unusable. A lost admin session still should.
        if (error?.status === 401) throw error;
      }
    })
  );

  return bookings.map((booking) => {
    const userId = typeof booking?.user === 'string' ? booking.user : '';
    const user = userId ? users.get(userId) : null;
    return user ? { ...booking, user } : booking;
  });
}

export async function listAdminBookings(session, input = {}) {
  const validation = validateBookingListQuery(input);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const { page, limit, status, paymentStatus, tour, from, to, sortBy } =
    validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (status) params.set('status', status);
  if (paymentStatus) params.set('paymentStatus', paymentStatus);
  if (tour) params.set('tour', tour);
  if (from) params.set('from', expandBookingDateFilter(from, 'start'));
  if (to) params.set('to', expandBookingDateFilter(to, 'end'));
  if (sortBy) params.set('sortBy', sortBy);

  const data = await callAdminApi(
    session,
    `/v1/bookings?${params.toString()}`
  );
  const pageData = data?.bookings;

  if (!pageData || !Array.isArray(pageData.results)) {
    throw new AdminBffError(
      'The API returned an unexpected booking response.',
      502
    );
  }

  const bookings = await enrichBookingUsers(session, pageData.results);

  return {
    bookings,
    page: Number(pageData.page) || page,
    limit: Number(pageData.limit) || limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getAdminBooking(session, bookingId) {
  if (!isBookingId(bookingId)) {
    throw new AdminBffError('Invalid booking id', 400);
  }

  const data = await callAdminApi(session, `/v1/bookings/${bookingId}`);

  if (!data?.booking) {
    throw new AdminBffError('Booking not found', 404);
  }

  return data.booking;
}

export async function runAdminBookingAction(
  session,
  bookingId,
  action,
  { reason = '' } = {}
) {
  if (!isBookingId(bookingId)) {
    throw new AdminBffError('Invalid booking id', 400);
  }

  if (!BOOKING_ACTIONS.includes(action)) {
    throw new AdminBffError('Unknown booking action', 400);
  }

  let body;

  if (action === 'cancel') {
    const cancellation = validateCancellationReason(reason);

    if (!cancellation.valid) {
      throw new AdminBffError(cancellation.message, 400);
    }

    body = {
      reason: cancellation.value || 'Cancelled by an administrator',
    };
  }

  const data = await callAdminApi(
    session,
    `/v1/bookings/${bookingId}/${action}`,
    { method: 'POST', ...(body ? { body } : {}) }
  );

  if (!data?.booking) {
    throw new AdminBffError(
      'The API returned an unexpected booking response.',
      502
    );
  }

  return data.booking;
}
