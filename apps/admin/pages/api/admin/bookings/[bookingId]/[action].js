import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { runAdminBookingAction } from '../../../../../lib/booking-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const bookingId = firstQuery(req.query.bookingId);
  const action = firstQuery(req.query.action);
  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const booking = await runAdminBookingAction(
      context.session,
      bookingId,
      action,
      { reason: typeof body.reason === 'string' ? body.reason : '' }
    );
    return res.status(200).json({ ok: true, booking });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not update that booking. Please try again.'
    );
  }
}
