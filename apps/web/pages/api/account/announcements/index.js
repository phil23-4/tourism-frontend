import {
  filterAnnouncementQuery,
  validateAnnouncementListQuery,
} from '../../../../lib/announcements.js';
import { createServerSession } from '../../../../lib/server-session.js';
import { sendAccountError } from '../../../../lib/server-account.js';
import { allowMethods, sendUnauthorized } from '../../../../lib/server-bff.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET'])) return;

  const query = validateAnnouncementListQuery(req.query || {});

  if (!query.valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(query.errors)[0] || 'Check the inbox query.',
      errors: query.errors,
    });
  }

  const session = createServerSession(req, res);

  try {
    const result = await session.request(
      `/v1/users/me/announcements${filterAnnouncementQuery(query.value)}`
    );

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    return res.status(200).json({
      ok: true,
      results: result.data?.results || [],
      nextCursor: result.data?.nextCursor || null,
      unreadCount: result.data?.unreadCount ?? 0,
    });
  } catch (error) {
    if (error?.errorCode === 'INVALID_INBOX_CURSOR') {
      return res.status(400).json({
        ok: false,
        errorCode: 'INVALID_INBOX_CURSOR',
        message: 'That inbox page has expired. Reload your inbox and try again.',
      });
    }

    return sendAccountError(
      res,
      error,
      'We could not load your announcements. Please try again.'
    );
  }
}
