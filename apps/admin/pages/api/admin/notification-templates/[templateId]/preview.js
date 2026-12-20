import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { previewAdminNotificationTemplate } from '../../../../../lib/notification-templates-server.js';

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
    const preview = await previewAdminNotificationTemplate(
      context.session,
      req.query?.templateId,
      body
    );
    return res.status(200).json({ ok: true, preview });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not preview that notification template. Please try again.'
    );
  }
}
