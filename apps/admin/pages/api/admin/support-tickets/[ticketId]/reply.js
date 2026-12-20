import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { replyToAdminSupportTicket } from '../../../../../lib/support-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const ticketId = firstQuery(req.query.ticketId);
  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const result = await replyToAdminSupportTicket(
      context.session,
      ticketId,
      {
        body: body.body,
        subject: body.subject,
      }
    );
    return res.status(201).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not send that reply. Please try again.'
    );
  }
}
