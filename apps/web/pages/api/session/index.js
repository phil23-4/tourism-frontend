import { readSession } from '../../../lib/session.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const { user, accessToken, refreshToken } = readSession(req);

  res.setHeader('Cache-Control', 'no-store');

  return res.status(200).json({
    authenticated: Boolean(user && (accessToken || refreshToken)),
    user: user || null,
  });
}
