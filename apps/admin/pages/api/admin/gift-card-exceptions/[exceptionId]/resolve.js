import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { resolveAdminGiftCardException } from '../../../../../lib/gift-cards-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  try {
    const exception = await resolveAdminGiftCardException(
      context.session,
      req.query.exceptionId,
      req.body
    );
    return res.status(200).json({ ok: true, exception });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not resolve that gift card exception. Please try again.'
    );
  }
}
