import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { deactivateAdminPromoCode } from '../../../../../lib/promo-codes-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['POST'],
  });

  if (!context) return;

  try {
    const promoCode = await deactivateAdminPromoCode(
      context.session,
      req.query?.promoCodeId
    );
    return res.status(200).json({ ok: true, promoCode });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not deactivate that promotion code. Please try again.'
    );
  }
}
