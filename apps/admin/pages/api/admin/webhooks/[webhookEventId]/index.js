import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { getAdminWebhookEvent } from '../../../../../lib/webhooks-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const webhookEvent = await getAdminWebhookEvent(
      context.session,
      req.query?.webhookEventId
    );
    return res.status(200).json({ ok: true, webhookEvent });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that webhook event. Please try again.'
    );
  }
}
