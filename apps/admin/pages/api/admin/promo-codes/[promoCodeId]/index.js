import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  getAdminPromoCode,
  updateAdminPromoCode,
} from '../../../../../lib/promo-codes-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'PATCH'],
  });

  if (!context) return;

  const promoCodeId = req.query?.promoCodeId;

  if (req.method === 'GET') {
    try {
      const promoCode = await getAdminPromoCode(context.session, promoCodeId);
      return res.status(200).json({ ok: true, promoCode });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load that promotion code. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const promoCode = await updateAdminPromoCode(
      context.session,
      promoCodeId,
      body
    );
    return res.status(200).json({ ok: true, promoCode });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not update that promotion code. Please try again.'
    );
  }
}
