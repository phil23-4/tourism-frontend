import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { sendAdminAnnouncement } from '../../../../../lib/announcements-admin-server.js';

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
    const announcement = await sendAdminAnnouncement(
      context.session,
      req.query?.announcementId,
      body
    );
    return res.status(200).json({ ok: true, announcement });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not schedule that announcement. Please try again.'
    );
  }
}
