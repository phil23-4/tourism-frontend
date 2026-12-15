import {
  resolveBookingActor,
  sendBookingError,
  transitionBooking,
} from '../../../../../lib/booking-server.js';
import { BOOKING_ACTIONS } from '../../../../../lib/bookings.js';
import { createServerSession } from '../../../../../lib/server-session.js';
import { allowMethods, requireSameOrigin } from '../../../../../lib/server-bff.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;

  const bookingId = firstQuery(req.query.bookingId);
  const action = firstQuery(req.query.action);

  if (!BOOKING_ACTIONS.includes(action)) {
    return res.status(400).json({ ok: false, message: 'Unknown booking action' });
  }

  const session = createServerSession(req, res);

  try {
    const actor = await resolveBookingActor(session);

    if (actor.role !== 'admin') {
      return res
        .status(403)
        .json({ ok: false, message: 'Only administrators can manage bookings.' });
    }

    const booking = await transitionBooking(session, bookingId, action);
    return res.status(200).json({ ok: true, booking });
  } catch (error) {
    return sendBookingError(
      res,
      error,
      'We could not update that booking. Please try again.'
    );
  }
}
