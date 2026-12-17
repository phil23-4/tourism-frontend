import { channelIdentity } from '../../../lib/channel.js';
import { captureException } from '../../../lib/monitoring.js';
import { createServerSession } from '../../../lib/server-session.js';

// Returns a Channel Talk member hash for the signed-in account.
//
// The secret key must stay server-side: a browser that could compute the hash
// could boot as any member. The account is read from the API with the session
// access token rather than trusted from the browser-writable `user` cookie.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const secretKey = process.env.CHANNEL_SECRET_KEY;

  if (!secretKey) {
    return res.status(503).json({ ok: false, message: 'Chat is not configured' });
  }

  const session = createServerSession(req, res);

  try {
    const result = await session.request('/v1/users/me');

    if (!result.ok) {
      return res.status(401).json({ ok: false, message: 'Please sign in again.' });
    }

    const user = result.data?.user;

    if (!user?.id) {
      throw new Error('The API returned an unexpected account response');
    }

    return res.status(200).json({
      ok: true,
      ...channelIdentity(user, secretKey),
    });
  } catch (error) {
    captureException(error, { route: '/api/channel/identity' });
    return res
      .status(502)
      .json({ ok: false, message: 'Chat is temporarily unavailable.' });
  }
}
