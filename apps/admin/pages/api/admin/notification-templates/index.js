import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  createAdminNotificationTemplate,
  listAdminNotificationTemplates,
} from '../../../../lib/notification-templates-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminNotificationTemplates(
        context.session,
        req.query || {}
      );
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load notification templates. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const template = await createAdminNotificationTemplate(
      context.session,
      body
    );
    return res.status(201).json({ ok: true, template });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not create that notification template. Please try again.'
    );
  }
}
