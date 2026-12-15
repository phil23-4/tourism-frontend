import {
  createBooking,
  loadBookingsPage,
  resolveBookingActor,
  sendBookingError,
} from '../../../lib/booking-server.js';
import { validateBookingRequest } from '../../../lib/bookings.js';
import { createServerSession } from '../../../lib/server-session.js';
import { allowMethods, requireSameOrigin } from '../../../lib/server-bff.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET', 'POST'])) return;
  if (req.method === 'POST' && !requireSameOrigin(req, res)) return;

  const session = createServerSession(req, res);

  if (req.method === 'GET') {
    try {
      const actor = await resolveBookingActor(session);
      const result = await loadBookingsPage(session, actor, req.query);
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendBookingError(
        res,
        error,
        'We could not load your bookings. Please try again.'
      );
    }
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const booking = validateBookingRequest(body);

  if (!booking.valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(booking.errors)[0],
      errors: booking.errors,
    });
  }

  try {
    const actor = await resolveBookingActor(session);
    // Resolve the actor before creating so a stale user cookie cannot create a
    // booking with an identity different from the API token.
    if (!actor?.id) {
      throw Object.assign(new Error('Please sign in again.'), { status: 401 });
    }

    const created = await createBooking(session, booking.value);
    return res.status(201).json({ ok: true, booking: created });
  } catch (error) {
    return sendBookingError(
      res,
      error,
      'We could not create your booking. Please try again.'
    );
  }
}
