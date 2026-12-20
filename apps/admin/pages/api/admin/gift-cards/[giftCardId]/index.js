import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  getAdminGiftCard,
  updateAdminGiftCard,
} from '../../../../../lib/gift-cards-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'PATCH'],
  });

  if (!context) return;

  const giftCardId = req.query.giftCardId;

  try {
    if (req.method === 'GET') {
      const result = await getAdminGiftCard(context.session, giftCardId);
      return res.status(200).json({ ok: true, ...result });
    }

    const giftCard = await updateAdminGiftCard(
      context.session,
      giftCardId,
      req.body
    );
    return res.status(200).json({ ok: true, giftCard });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      req.method === 'GET'
        ? 'We could not load that gift card. Please try again.'
        : 'We could not update that gift card. Please try again.'
    );
  }
}
