import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  getAdminSupportTicket,
  updateAdminSupportTicket,
} from '../../../../../lib/support-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'PATCH'],
  });

  if (!context) return;

  const ticketId = firstQuery(req.query.ticketId);

  if (req.method === 'GET') {
    try {
      const result = await getAdminSupportTicket(context.session, ticketId, {
        messagesPage: firstQuery(req.query.messagesPage),
        messagesLimit: firstQuery(req.query.messagesLimit),
      });
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load that support ticket. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const result = await updateAdminSupportTicket(
      context.session,
      ticketId,
      body
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not update that support ticket. Please try again.'
    );
  }
}
