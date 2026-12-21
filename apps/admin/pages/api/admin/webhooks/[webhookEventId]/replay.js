import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { replayAdminWebhookEvent } from '../../../../../lib/webhooks-server.js';

function readIdempotencyKey(req) {
  const header = req.headers?.['idempotency-key'];
  return Array.isArray(header) ? header[0] : header;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const webhookEvent = await replayAdminWebhookEvent(
      context.session,
      req.query?.webhookEventId,
      { reason: typeof body.reason === 'string' ? body.reason : '' },
      { idempotencyKey: readIdempotencyKey(req) }
    );
    return res.status(202).json({ ok: true, webhookEvent });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not replay that webhook event. Please try again.'
    );
  }
}
