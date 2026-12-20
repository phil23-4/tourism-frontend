import { apiRequest } from '@visit-zimbabwe/shared/api';
import { allowMethods, requireSameOrigin } from '../../../lib/server-bff.js';
import { validateGiftCardBalanceInput } from '../../../lib/gift-cards.js';
import { sendGiftCardError } from '../../../lib/gift-cards-server.js';

// Balance lookup bridge. Only the code + email pair is forwarded; every
// not-found case is collapsed to one uniform body by sendGiftCardError.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
  const input = validateGiftCardBalanceInput(body);

  if (!input.valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(input.errors)[0],
      errors: input.errors,
    });
  }

  try {
    const payload = await apiRequest('/v1/gift-cards/balance', {
      method: 'POST',
      body: input.value,
    });

    if (!payload?.giftCard || typeof payload.giftCard !== 'object') {
      return res.status(502).json({
        ok: false,
        message:
          'We could not check that gift card right now. Please try again.',
      });
    }

    return res.status(200).json({ ok: true, giftCard: payload.giftCard });
  } catch (error) {
    return sendGiftCardError(res, error, {
      fallback: 'We could not check that gift card right now. Please try again.',
    });
  }
}
