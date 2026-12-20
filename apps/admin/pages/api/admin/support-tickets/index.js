import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { listAdminSupportTickets } from '../../../../lib/support-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const result = await listAdminSupportTickets(context.session, req.query);
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load support tickets. Please try again.'
    );
  }
}
