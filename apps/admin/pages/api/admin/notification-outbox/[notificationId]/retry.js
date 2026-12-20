import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { retryAdminNotification } from '../../../../../lib/notification-outbox-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  try {
    const notification = await retryAdminNotification(
      context.session,
      req.query.notificationId,
      req.body
    );
    return res.status(202).json({ ok: true, notification });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not retry that notification. Please try again.'
    );
  }
}
