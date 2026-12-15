// Server-only booking helpers for the same-origin BFF routes.

import { randomUUID } from 'node:crypto';
import { apiRequest } from './api.js';
import { captureException } from './monitoring.js';
import { getId, isObjectId } from './ids.js';
import {
  BOOKING_ACTIONS,
  validateBookingListQuery,
} from './bookings.js';

function bookingError(status, message, errorCode) {
  const error = new Error(message);
  error.status = status;
  if (errorCode) error.errorCode = errorCode;
  return error;
}

export async function resolveBookingActor(session) {
  if (session.user?.id) return session.user;

  const result = await session.request('/v1/users/me');

  if (!result.ok) throw bookingError(401, 'Please sign in again.');

  const user = result.data?.user;
  if (!user?.id) {
    throw bookingError(502, 'The API returned an unexpected account response');
  }

  return user;
}

async function enrichAdminBookingUsers(session, actor, bookings) {
  if (actor.role !== 'admin') return bookings;

  const ids = [
    ...new Set(
      bookings
        .map((booking) => getId(booking.user))
        .filter((id) => isObjectId(id))
    ),
  ];

  if (ids.length === 0) return bookings;

  const users = new Map();
  await Promise.all(
    ids.map(async (id) => {
      try {
        const result = await session.request(`/v1/users/${id}`);
        const user = result.data?.user;

        if (user?.id) {
          users.set(id, {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
          });
        }
      } catch (error) {
        if (error?.status !== 404) {
          captureException(error, { route: 'booking-list-user-enrichment' });
        }
      }
    })
  );

  if (users.size === 0) return bookings;

  return bookings.map((booking) => {
    const userId = getId(booking.user);
    const user = userId ? users.get(userId) : null;
    return user ? { ...booking, user } : booking;
  });
}

async function loadAdminOwnBookings(session, actor, status) {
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

  return all.filter((booking) => getId(booking.user) === actor.id);
}

export async function loadBookingsPage(session, actor, input = {}) {
  const query = validateBookingListQuery(input);

  if (!query.valid) {
    throw bookingError(400, Object.values(query.errors)[0]);
  }

  const params = new URLSearchParams({
    page: String(query.value.page),
    limit: String(query.value.limit),
  });

  if (query.value.status) params.set('status', query.value.status);

  // The API's admin booking list contains every user's bookings. The account
  // "My bookings" page asks for mine=1, so an admin still gets a personal
  // list rather than the whole operations queue.
  if (actor.role === 'admin' && input.mine === '1') {
    const own = await loadAdminOwnBookings(
      session,
      actor,
      query.value.status
    );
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

  const result = await session.request(`/v1/bookings?${params.toString()}`);

  if (!result.ok) throw bookingError(401, 'Please sign in again.');

  const pageData = result.data?.bookings;

  if (!pageData) {
    throw bookingError(502, 'The API returned an unexpected booking response');
  }

  const bookings = await enrichAdminBookingUsers(
    session,
    actor,
    pageData.results || []
  );

  return {
    bookings,
    page: Number(pageData.page) || query.value.page,
    limit: Number(pageData.limit) || query.value.limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

export async function getBooking(session, bookingId) {
  if (!isObjectId(bookingId)) {
    throw bookingError(400, 'Invalid booking id');
  }

  const result = await session.request(`/v1/bookings/${bookingId}`);

  if (!result.ok) throw bookingError(401, 'Please sign in again.');
  if (!result.data?.booking) {
    throw bookingError(404, 'Booking not found');
  }

  return result.data.booking;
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

export async function cancelBooking(session, bookingId, reason) {
  if (!isObjectId(bookingId)) {
    throw bookingError(400, 'Invalid booking id');
  }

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

export async function transitionBooking(session, bookingId, action) {
  if (!isObjectId(bookingId)) {
    throw bookingError(400, 'Invalid booking id');
  }

  if (!BOOKING_ACTIONS.includes(action)) {
    throw bookingError(400, 'Unknown booking action');
  }

  const result = await session.request(
    `/v1/bookings/${bookingId}/${action}`,
    { method: 'POST' }
  );

  if (!result.ok) throw bookingError(401, 'Please sign in again.');
  if (!result.data?.booking) {
    throw bookingError(502, 'The API returned an unexpected booking response');
  }

  return result.data.booking;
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
    return res.status(401).json({ ok: false, message: 'Please sign in again.' });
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

  captureException(error, { route: 'bookings' });

  return res.status(502).json({ ok: false, message: fallback });
}
