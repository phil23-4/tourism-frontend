import {
  getBooking,
  resolveBookingActor,
  sendBookingError,
} from '../../../../lib/booking-server.js';
import { createServerSession } from '../../../../lib/server-session.js';
import { allowMethods } from '../../../../lib/server-bff.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET'])) return;

  const session = createServerSession(req, res);

  try {
    const actor = await resolveBookingActor(session);
    const booking = await getBooking(
      session,
      firstQuery(req.query.bookingId),
      actor
    );
    return res.status(200).json({ ok: true, booking });
  } catch (error) {
    return sendBookingError(
      res,
      error,
      'We could not load that booking. Please try again.'
    );
  }
}
