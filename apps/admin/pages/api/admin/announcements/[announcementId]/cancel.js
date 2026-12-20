import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { cancelAdminAnnouncement } from '../../../../../lib/announcements-admin-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['POST'],
  });

  if (!context) return;

  try {
    const announcement = await cancelAdminAnnouncement(
      context.session,
      req.query?.announcementId
    );
    return res.status(200).json({ ok: true, announcement });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not cancel that announcement. Please try again.'
    );
  }
}
