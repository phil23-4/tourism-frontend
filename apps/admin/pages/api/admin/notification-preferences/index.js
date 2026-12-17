import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  getAdminNotificationPreferences,
  updateAdminNotificationPreferences,
} from '../../../../lib/settings-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'PATCH'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const preferences = await getAdminNotificationPreferences(
        context.session
      );
      return res.status(200).json({ ok: true, preferences });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load notification preferences. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const preferences = await updateAdminNotificationPreferences(
      context.session,
      body
    );
    return res.status(200).json({ ok: true, preferences });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not save notification preferences. Please try again.'
    );
  }
}
