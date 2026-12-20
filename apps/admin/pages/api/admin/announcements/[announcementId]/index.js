import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  getAdminAnnouncement,
  updateAdminAnnouncement,
} from '../../../../../lib/announcements-admin-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'PATCH'],
  });

  if (!context) return;

  const announcementId = req.query?.announcementId;

  if (req.method === 'GET') {
    try {
      const announcement = await getAdminAnnouncement(
        context.session,
        announcementId
      );
      return res.status(200).json({ ok: true, announcement });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load that announcement. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const announcement = await updateAdminAnnouncement(
      context.session,
      announcementId,
      body
    );
    return res.status(200).json({ ok: true, announcement });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not update that announcement. Please try again.'
    );
  }
}
