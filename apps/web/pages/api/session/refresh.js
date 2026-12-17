import { apiRequest } from '@visit-zimbabwe/shared/api';
import { captureException } from '../../../lib/monitoring.js';
import { isSameOriginRequest } from '../../../lib/request.js';
import { clearSessionCookies, readSession, setSessionCookies } from '../../../lib/session.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  if (!isSameOriginRequest(req)) {
    return res.status(403).json({ ok: false, message: 'Cross-origin request refused' });
  }

  const { refreshToken } = readSession(req);

  if (!refreshToken) {
    clearSessionCookies(res);
    return res.status(401).json({ ok: false, message: 'Please sign in again' });
  }

  try {
    const data = await apiRequest('/v1/auth/refresh-tokens', {
      method: 'POST',
      body: { refreshToken },
    });

    const accessToken = data?.access?.token;
    const nextRefreshToken = data?.refresh?.token;

    if (!accessToken || !nextRefreshToken) {
      throw new Error('The API returned an unexpected refresh response');
    }

    setSessionCookies(res, { accessToken, refreshToken: nextRefreshToken });
    return res.status(200).json({ ok: true });
  } catch (error) {
    clearSessionCookies(res);

    if (error?.status !== 401 && error?.status !== 400) {
      captureException(error, { route: '/api/session/refresh' });
    }

    return res.status(401).json({ ok: false, message: 'Please sign in again' });
  }
}
