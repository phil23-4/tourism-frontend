import { allowMethods, requireSameOrigin } from '../../../../../lib/server-bff.js';
import {
  firstQueryValue,
  requestSupportThread,
  sendSupportError,
  supportError,
} from '../../../../../lib/support-server.js';
import { validateSupportReply } from '../../../../../lib/support.js';
import { isObjectId } from '../../../../../lib/ids.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;

  const ticketId = firstQueryValue(req.query?.ticketId);
  if (!isObjectId(ticketId)) {
    return res.status(400).json({ ok: false, message: 'Invalid support ticket id' });
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
  const input = validateSupportReply(body);

  if (!input.valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(input.errors)[0],
      errors: input.errors,
    });
  }

  try {
    // The API's reply validation expects `{ body: string }`; send only that.
    const payload = await requestSupportThread(
      req,
      res,
      `/v1/support/tickets/${ticketId}/messages`,
      { method: 'POST', body: { body: input.value.body } }
    );

    if (!payload?.ticket) {
      throw supportError(502, 'The API returned an unexpected support response');
    }

    return res.status(201).json({
      ok: true,
      ticket: payload.ticket,
      message: payload.message || null,
    });
  } catch (error) {
    return sendSupportError(
      res,
      error,
      'We could not send your reply. Please try again.'
    );
  }
}
