import { randomUUID } from 'node:crypto';
import {
  GIFT_CARD_ERROR_COPY,
  readGiftCardIdempotencyKey,
  validateGiftCardCode,
} from '../../../../lib/gift-card-redemption.js';
import {
  redeemBookingGiftCard,
  resolveBookingActor,
  sendBookingError,
} from '../../../../lib/booking-server.js';
import { isObjectId } from '../../../../lib/ids.js';
import { createServerSession } from '../../../../lib/server-session.js';
import { allowMethods, requireSameOrigin } from '../../../../lib/server-bff.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;

  const bookingId = firstQuery(req.query?.bookingId);

  if (!isObjectId(bookingId)) {
    return res.status(400).json({ ok: false, message: 'Invalid booking id.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const code = validateGiftCardCode(body.code);

  if (!code.valid) {
    return res.status(400).json({ ok: false, message: code.message });
  }

  const idempotency = readGiftCardIdempotencyKey(req.headers || {});

  if (idempotency.present && !idempotency.valid) {
    return res.status(400).json({
      ok: false,
      errorCode: 'IDEMPOTENCY_KEY_INVALID',
      message: GIFT_CARD_ERROR_COPY.IDEMPOTENCY_KEY_INVALID,
    });
  }

  const idempotencyKey =
    idempotency.valid && idempotency.value ? idempotency.value : randomUUID();
  const session = createServerSession(req, res);

  try {
    const actor = await resolveBookingActor(session);
    const result = await redeemBookingGiftCard(
      session,
      bookingId,
      { code: code.value, idempotencyKey },
      actor
    );

    return res.status(200).json({
      ok: true,
      booking: result.booking,
      giftCard: result.giftCard,
      transaction: result.transaction,
    });
  } catch (error) {
    return sendBookingError(
      res,
      error,
      'We could not apply that gift card. Please try again.'
    );
  }
}
