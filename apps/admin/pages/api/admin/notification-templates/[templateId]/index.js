import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  getAdminNotificationTemplate,
  updateAdminNotificationTemplate,
} from '../../../../../lib/notification-templates-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'PATCH'],
  });

  if (!context) return;

  const templateId = req.query?.templateId;

  if (req.method === 'GET') {
    try {
      const template = await getAdminNotificationTemplate(
        context.session,
        templateId
      );
      return res.status(200).json({ ok: true, template });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load that notification template. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const template = await updateAdminNotificationTemplate(
      context.session,
      templateId,
      body
    );
    return res.status(200).json({ ok: true, template });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not update that notification template. Please try again.'
    );
  }
}
