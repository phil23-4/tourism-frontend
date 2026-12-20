import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { resendAdminNotificationTemplate } from '../../../../../lib/notification-templates-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['POST'],
  });

  if (!context) return;

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const notification = await resendAdminNotificationTemplate(
      context.session,
      req.query?.templateId,
      body
    );
    return res.status(202).json({ ok: true, notification });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not resend that notification template. Please try again.'
    );
  }
}
