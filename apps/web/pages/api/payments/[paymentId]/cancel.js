import {
  allowMethods,
  requireSameOrigin,
} from '../../../../lib/server-bff.js';
import { createServerSession } from '../../../../lib/server-session.js';
import { sendBookingError } from '../../../../lib/booking-server.js';
import { cancelBookingPayment } from '../../../../lib/payment-server.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;

  const paymentId = req.query?.paymentId;
  const session = createServerSession(req, res);

  try {
    const payment = await cancelBookingPayment(session, paymentId);
    return res.status(200).json({ ok: true, payment });
  } catch (error) {
    return sendBookingError(
      res,
      error,
      'We could not cancel that payment. Please try again.'
    );
  }
}
