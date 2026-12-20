import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { cleanupAdminMediaOrphans } from '../../../../lib/media-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  try {
    const cleanup = await cleanupAdminMediaOrphans(
      context.session,
      req.body
    );
    return res.status(200).json({ ok: true, cleanup });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not clean up orphaned media. Please try again.'
    );
  }
}
