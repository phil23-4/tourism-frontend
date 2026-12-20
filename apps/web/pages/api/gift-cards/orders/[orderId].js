import { apiRequest } from '@visit-zimbabwe/shared/api';
import { allowMethods, requireSameOrigin } from '../../../../lib/server-bff.js';
import {
  isValidGiftCardOrderId,
  parseGiftCardReceiptTokenHeader,
} from '../../../../lib/gift-cards.js';
import {
  sendGiftCardError,
  sendGiftCardOrderNotFound,
} from '../../../../lib/gift-cards-server.js';

// Public order-status bridge. The receipt token arrives ONLY in the
// X-Gift-Card-Receipt-Token request header from browser storage and is passed
// to the API without ever being echoed, logged or put in a URL.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');

  if (!allowMethods(req, res, ['GET'])) return;
  if (!requireSameOrigin(req, res)) return;

  const rawOrderId = Array.isArray(req.query?.orderId)
    ? req.query.orderId[0]
    : req.query?.orderId;
  const orderId =
    typeof rawOrderId === 'string' ? rawOrderId.trim() : '';

  // An invalid id, missing token or unknown order all receive the same 404
  // body so the response never reveals whether an order exists.
  if (!isValidGiftCardOrderId(orderId)) {
    return sendGiftCardOrderNotFound(res);
  }

  const receipt = parseGiftCardReceiptTokenHeader(
    req.headers?.['x-gift-card-receipt-token']
  );
  if (!receipt.valid || !receipt.token) {
    return sendGiftCardOrderNotFound(res);
  }

  try {
    const payload = await apiRequest(
      `/v1/gift-cards/orders/${encodeURIComponent(orderId)}`,
      { headers: { 'X-Gift-Card-Receipt-Token': receipt.token } }
    );

    if (!payload?.order || typeof payload.order !== 'object') {
      return res.status(502).json({
        ok: false,
        message:
          'We could not load this order right now. Please try again shortly.',
      });
    }

    return res.status(200).json({
      ok: true,
      order: payload.order,
      ...(payload.giftCard ? { giftCard: payload.giftCard } : {}),
    });
  } catch (error) {
    return sendGiftCardError(res, error, {
      fallback:
        'We could not load this order right now. Please try again shortly.',
    });
  }
}
