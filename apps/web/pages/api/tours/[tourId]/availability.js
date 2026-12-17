import {
  getBookingAvailability,
  sendBookingError,
} from '../../../../lib/booking-server.js';
import { allowMethods } from '../../../../lib/server-bff.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET'])) return;

  try {
    const availability = await getBookingAvailability(
      firstQuery(req.query.tourId)
    );
    return res.status(200).json({ ok: true, availability });
  } catch (error) {
    return sendBookingError(
      res,
      error,
      'We could not load availability for this tour. Please try again.'
    );
  }
}
