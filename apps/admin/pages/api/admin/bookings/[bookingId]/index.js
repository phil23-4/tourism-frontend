import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { getAdminBooking } from '../../../../../lib/booking-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  const bookingId = Array.isArray(req.query.bookingId)
    ? req.query.bookingId[0]
    : req.query.bookingId;

  try {
    const booking = await getAdminBooking(context.session, bookingId);
    return res.status(200).json({ ok: true, booking });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that booking. Please try again.'
    );
  }
}
