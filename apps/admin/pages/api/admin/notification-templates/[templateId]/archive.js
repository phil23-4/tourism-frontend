import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { archiveAdminNotificationTemplate } from '../../../../../lib/notification-templates-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['POST'],
  });

  if (!context) return;

  try {
    const template = await archiveAdminNotificationTemplate(
      context.session,
      req.query?.templateId
    );
    return res.status(200).json({ ok: true, template });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not archive that notification template. Please try again.'
    );
  }
}
