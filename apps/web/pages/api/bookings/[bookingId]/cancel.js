import {
  cancelBooking,
  resolveBookingActor,
  sendBookingError,
} from '../../../../lib/booking-server.js';
import { validateCancellationReason } from '../../../../lib/bookings.js';
import { createServerSession } from '../../../../lib/server-session.js';
import { allowMethods, requireSameOrigin } from '../../../../lib/server-bff.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const reason = validateCancellationReason(body.reason);

  if (!reason.valid) {
    return res.status(400).json({ ok: false, message: reason.message });
  }

  const session = createServerSession(req, res);

  try {
    const actor = await resolveBookingActor(session);
    const booking = await cancelBooking(
      session,
      firstQuery(req.query.bookingId),
      reason.value,
      actor
    );
    return res.status(200).json({ ok: true, booking });
  } catch (error) {
    return sendBookingError(
      res,
      error,
      'We could not cancel that booking. Please try again.'
    );
  }
}
