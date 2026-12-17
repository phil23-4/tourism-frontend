import {
  hasAdminSession,
  readAdminSession,
} from '../../../lib/admin-session.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const session = readAdminSession(req);

  res.setHeader('Cache-Control', 'no-store');

  return res.status(200).json({
    authenticated: hasAdminSession(session),
    user: session.user || null,
  });
}
