import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  createAdminAnnouncement,
  listAdminAnnouncements,
} from '../../../../lib/announcements-admin-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminAnnouncements(
        context.session,
        req.query || {}
      );
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load announcements. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const announcement = await createAdminAnnouncement(context.session, body);
    return res.status(201).json({ ok: true, announcement });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not create that announcement draft. Please try again.'
    );
  }
}
