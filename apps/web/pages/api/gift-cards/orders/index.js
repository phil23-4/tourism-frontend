import { apiRequest } from '@visit-zimbabwe/shared/api';
import { allowMethods, requireSameOrigin } from '../../../../lib/server-bff.js';
import {
  createGiftCardIdempotencyKey,
  giftCardErrorMessage,
  parseGiftCardIdempotencyKey,
  validateGiftCardOrderInput,
} from '../../../../lib/gift-cards.js';
import { sendGiftCardError } from '../../../../lib/gift-cards-server.js';

// Same-origin bridge for creating a gift-card order. Only whitelisted body
// fields are forwarded: amount and currency always come from the API product.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
  const input = validateGiftCardOrderInput(body);

  if (!input.valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(input.errors)[0],
      errors: input.errors,
    });
  }

  const parsedKey = parseGiftCardIdempotencyKey(
    req.headers?.['idempotency-key']
  );
  if (!parsedKey.valid) {
    return res.status(400).json({
      ok: false,
      errorCode: 'IDEMPOTENCY_KEY_INVALID',
      message: giftCardErrorMessage('IDEMPOTENCY_KEY_INVALID'),
    });
  }

  // The browser supplies a per-submit key so retries are safe. If one is not
  // supplied (for example a direct call), generate a key so the API's own
  // retry of this request cannot create a duplicate order.
  const idempotencyKey =
    parsedKey.key || createGiftCardIdempotencyKey();

  try {
    const payload = await apiRequest('/v1/gift-cards/orders', {
      method: 'POST',
      body: input.value,
      headers: { 'Idempotency-Key': idempotencyKey },
    });

    if (
      !payload?.order?.id ||
      typeof payload?.receiptToken !== 'string' ||
      !payload.receiptToken
    ) {
      return res.status(502).json({
        ok: false,
        message:
          'We could not confirm your gift-card order with the provider. Please try again.',
      });
    }

    return res.status(payload.replayed ? 200 : 201).json({
      ok: true,
      order: payload.order,
      checkout: payload.checkout || {},
      receiptToken: payload.receiptToken,
      receiptTokenExpiresAt: payload.receiptTokenExpiresAt || null,
      ...(payload.replayed ? { replayed: true } : {}),
    });
  } catch (error) {
    return sendGiftCardError(res, error, {
      fallback:
        'We could not start your gift-card order right now. No gift card was issued. Please try again.',
    });
  }
}
