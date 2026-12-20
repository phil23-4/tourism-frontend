import { allowMethods, requireSameOrigin } from '../../../lib/server-bff.js';
import {
  loadGiftCardProducts,
  sendGiftCardError,
} from '../../../lib/gift-cards-server.js';

// Public catalogue proxy. The price, currency and available providers come
// only from the API; the response is never shared-cached.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');

  if (!allowMethods(req, res, ['GET'])) return;
  if (!requireSameOrigin(req, res)) return;

  try {
    const products = await loadGiftCardProducts();
    return res.status(200).json({ ok: true, products });
  } catch (error) {
    return sendGiftCardError(res, error, {
      fallback:
        'We could not load the gift-card options right now. Please try again.',
    });
  }
}
