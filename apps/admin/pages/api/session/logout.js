import { apiRequest } from '@visit-zimbabwe/shared/api';
import {
  clearAdminSessionCookies,
  readAdminSession,
} from '../../../lib/admin-session.js';
import { isSameOriginRequest } from '../../../lib/request.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  if (!isSameOriginRequest(req)) {
    return res.status(403).json({ ok: false, message: 'Cross-origin request refused' });
  }

  const { refreshToken } = readAdminSession(req);

  try {
    if (refreshToken) {
      // Best effort: the token may already be rotated or expired.
      await apiRequest('/v1/auth/logout', { method: 'POST', body: { refreshToken } });
    }
  } catch (error) {
    // Local sign-out must succeed even if the API is unreachable.
  } finally {
    clearAdminSessionCookies(res);
  }

  return res.status(200).json({ ok: true });
}
