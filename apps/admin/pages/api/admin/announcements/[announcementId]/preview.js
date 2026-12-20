import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { previewAdminAnnouncement } from '../../../../../lib/announcements-admin-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET'],
  });

  if (!context) return;

  try {
    const preview = await previewAdminAnnouncement(
      context.session,
      req.query?.announcementId
    );
    return res.status(200).json({ ok: true, preview });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not preview that announcement. Please try again.'
    );
  }
}
