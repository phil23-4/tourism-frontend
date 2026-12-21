import { allowMethods } from '../../../../lib/server-bff.js';
import {
  getBookingPaymentSchedule,
  sendBookingError,
} from '../../../../lib/booking-server.js';
import { isObjectId } from '../../../../lib/ids.js';
import { createServerSession } from '../../../../lib/server-session.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET'])) return;

  const bookingId = firstQuery(req.query.bookingId);

  if (!isObjectId(bookingId)) {
    return res.status(400).json({ ok: false, message: 'Invalid booking id.' });
  }

  const session = createServerSession(req, res);

  try {
    const schedule = await getBookingPaymentSchedule(session, bookingId);
    return res.status(200).json({ ok: true, schedule });
  } catch (error) {
    return sendBookingError(
      res,
      error,
      'We could not load the payment schedule. Please try again.'
    );
  }
}
