import { validatePasswordChange } from '../../../lib/account.js';
import { isSameOriginRequest } from '../../../lib/request.js';
import { sendAccountError } from '../../../lib/server-account.js';
import { createServerSession } from '../../../lib/server-session.js';
import { clearSessionCookies } from '../../../lib/session.js';

function unauthorized(res) {
  return res.status(401).json({ ok: false, message: 'Please sign in again.' });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'PATCH') {
    res.setHeader('Allow', 'PATCH');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  if (!isSameOriginRequest(req)) {
    return res.status(403).json({ ok: false, message: 'Cross-origin request refused' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : null;

  if (!body) {
    return res.status(400).json({ ok: false, message: 'Invalid request body' });
  }

  const { valid, errors, value } = validatePasswordChange(body);

  if (!valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(errors)[0] || 'Check your details and try again.',
      errors,
    });
  }

  const session = createServerSession(req, res);

  try {
    const result = await session.request('/v1/auth/change-password', {
      method: 'PATCH',
      body: value,
    });

    if (!result.ok) return unauthorized(res);

    // The API revokes every refresh token and binds access tokens to the old
    // password, so the user has to sign in again with the new one.
    clearSessionCookies(res);

    return res.status(200).json({
      ok: true,
      signedOut: true,
      message: 'Password updated. Sign in again with your new password.',
    });
  } catch (error) {
    const message = String(error?.message || '').toLowerCase();

    if (error?.status === 400 && message.includes('do not match')) {
      return res.status(400).json({
        ok: false,
        message: 'Your current password is incorrect.',
      });
    }

    if (error?.status === 400 && message.includes('cannot be the same')) {
      return res.status(400).json({
        ok: false,
        message: 'Choose a password that is different from your current one.',
      });
    }

    return sendAccountError(
      res,
      error,
      'We could not update your password. Please try again.'
    );
  }
}
