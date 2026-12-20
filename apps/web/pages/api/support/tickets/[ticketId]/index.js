import { allowMethods } from '../../../../../lib/server-bff.js';
import {
  firstQueryValue,
  requestSupportThread,
  sendSupportError,
  supportError,
} from '../../../../../lib/support-server.js';
import { isObjectId } from '../../../../../lib/ids.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET'])) return;

  const ticketId = firstQueryValue(req.query?.ticketId);
  if (!isObjectId(ticketId)) {
    return res.status(400).json({ ok: false, message: 'Invalid support ticket id' });
  }

  try {
    const payload = await requestSupportThread(
      req,
      res,
      `/v1/support/tickets/${ticketId}`
    );

    if (!payload?.ticket) {
      throw supportError(502, 'The API returned an unexpected support response');
    }

    return res.status(200).json({ ok: true, ticket: payload.ticket });
  } catch (error) {
    return sendSupportError(
      res,
      error,
      'We could not load that support ticket. Please try again.'
    );
  }
}
