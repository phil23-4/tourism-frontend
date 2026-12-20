import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { getAdminNotification } from '../../../../../lib/notification-outbox-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const notification = await getAdminNotification(
      context.session,
      req.query.notificationId
    );
    return res.status(200).json({ ok: true, notification });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that notification. Please try again.'
    );
  }
}
