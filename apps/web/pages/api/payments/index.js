import { randomUUID } from 'node:crypto';
import {
  allowMethods,
  requireSameOrigin,
} from '../../../lib/server-bff.js';
import { createServerSession } from '../../../lib/server-session.js';
import {
  getBooking,
  resolveBookingActor,
  sendBookingError,
} from '../../../lib/booking-server.js';
import {
  createBookingPayment,
  listBookingPayments,
} from '../../../lib/payment-server.js';
import { isObjectId } from '../../../lib/ids.js';
import { validatePaymentRequest } from '../../../lib/payments.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET', 'POST'])) return;

  if (req.method === 'GET') {
    const bookingId = firstQuery(req.query.booking);

    if (!isObjectId(bookingId)) {
      return res
        .status(400)
        .json({ ok: false, message: 'Choose a valid booking.' });
    }

    const session = createServerSession(req, res);

    try {
      const actor = await resolveBookingActor(session);
      await getBooking(session, bookingId, actor);
      const result = await listBookingPayments(session, bookingId);
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendBookingError(
        res,
        error,
        'We could not load your payments. Please try again.'
      );
    }
  }

  if (!requireSameOrigin(req, res)) return;

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const validation = validatePaymentRequest(body);

  if (!validation.valid) {
    return res.status(400).json({
      ok: false,
      message:
        Object.values(validation.errors)[0] || 'Check your payment details.',
      errors: validation.errors,
    });
  }

  const rawKey = req.headers?.['idempotency-key'];
  let idempotencyKey = randomUUID();

  if (rawKey !== undefined) {
    if (
      typeof rawKey !== 'string' ||
      !/^[A-Za-z0-9._:-]{8,128}$/.test(rawKey)
    ) {
      return res.status(400).json({
        ok: false,
        errorCode: 'IDEMPOTENCY_KEY_INVALID',
        message: 'The payment request key was not valid. Please try again.',
      });
    }
    idempotencyKey = rawKey;
  }

  const session = createServerSession(req, res);

  try {
    const actor = await resolveBookingActor(session);
    const result = await createBookingPayment(
      session,
      validation.value,
      actor,
      idempotencyKey
    );

    return res.status(201).json({ ok: true, ...result });
  } catch (error) {
    return sendBookingError(
      res,
      error,
      'We could not start that payment. Please try again.'
    );
  }
}
