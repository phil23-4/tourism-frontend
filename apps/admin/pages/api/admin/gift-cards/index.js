import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  issueAdminGiftCard,
  listAdminGiftCards,
} from '../../../../lib/gift-cards-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminGiftCards(context.session, req.query);
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load gift cards. Please try again.'
      );
    }
  }

  try {
    const giftCard = await issueAdminGiftCard(context.session, req.body);
    return res.status(201).json({ ok: true, giftCard });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not issue that gift card. Please try again.'
    );
  }
}
