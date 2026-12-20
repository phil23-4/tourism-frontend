import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { voidAdminGiftCard } from '../../../../../lib/gift-cards-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  try {
    const giftCard = await voidAdminGiftCard(
      context.session,
      req.query.giftCardId,
      req.body
    );
    return res.status(200).json({ ok: true, giftCard });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not void that gift card. Please try again.'
    );
  }
}
