import { randomUUID } from 'node:crypto';
import {
  allowMethods,
  requireSameOrigin,
} from '../../../../lib/server-bff.js';
import {
  createBookingPaymentSchedule,
  getBookingPaymentSchedule,
  resolveBookingActor,
  sendBookingError,
} from '../../../../lib/booking-server.js';
import { isObjectId } from '../../../../lib/ids.js';
import { createServerSession } from '../../../../lib/server-session.js';
import {
  validatePaymentScheduleRequest,
} from '../../../../lib/bookings.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET', 'POST'])) return;

  const bookingId = firstQuery(req.query.bookingId);

  if (!isObjectId(bookingId)) {
    return res.status(400).json({ ok: false, message: 'Invalid booking id.' });
  }

  if (req.method === 'GET') {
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

  if (!requireSameOrigin(req, res)) return;

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const validation = validatePaymentScheduleRequest(body);

  if (!validation.valid) {
    return res.status(400).json({
      ok: false,
      message:
        Object.values(validation.errors)[0] ||
        'Check the payment schedule details.',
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
    const schedule = await createBookingPaymentSchedule(
      session,
      bookingId,
      validation.value,
      actor,
      idempotencyKey
    );

    return res.status(201).json({ ok: true, schedule });
  } catch (error) {
    return sendBookingError(
      res,
      error,
      'We could not create a payment schedule. Please try again.'
    );
  }
}
