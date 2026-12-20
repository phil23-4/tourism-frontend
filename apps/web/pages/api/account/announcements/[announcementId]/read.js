import { isObjectId } from '../../../../../lib/ids.js';
import { createServerSession } from '../../../../../lib/server-session.js';
import { sendAccountError } from '../../../../../lib/server-account.js';
import {
  allowMethods,
  requireSameOrigin,
  sendUnauthorized,
} from '../../../../../lib/server-bff.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;

  const rawId = Array.isArray(req.query?.announcementId)
    ? req.query.announcementId[0]
    : req.query?.announcementId;
  const announcementId = typeof rawId === 'string' ? rawId : '';

  if (!isObjectId(announcementId)) {
    return res.status(400).json({
      ok: false,
      message: 'Invalid announcement id.',
    });
  }

  const session = createServerSession(req, res);

  try {
    const result = await session.request(
      `/v1/users/me/announcements/${announcementId}/read`,
      { method: 'POST' }
    );

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    return res.status(200).json({
      ok: true,
      delivery: result.data?.delivery || null,
      unreadCount: result.data?.unreadCount ?? null,
    });
  } catch (error) {
    if (error?.errorCode === 'INBOX_ITEM_NOT_FOUND') {
      return res.status(404).json({
        ok: false,
        errorCode: 'INBOX_ITEM_NOT_FOUND',
        message: 'That announcement is no longer in your inbox.',
      });
    }

    return sendAccountError(
      res,
      error,
      'We could not mark that announcement as read. Please try again.'
    );
  }
}
