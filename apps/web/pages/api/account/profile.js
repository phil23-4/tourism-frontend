import { validateProfileInput } from '../../../lib/account.js';
import { isSameOriginRequest } from '../../../lib/request.js';
import { sendAccountError } from '../../../lib/server-account.js';
import { createServerSession } from '../../../lib/server-session.js';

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

  const { valid, errors, value } = validateProfileInput(body);

  if (!valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(errors)[0] || 'Check your details and try again.',
      errors,
    });
  }

  const session = createServerSession(req, res);

  try {
    let profile = null;

    try {
      const result = await session.request('/v1/profiles/me', {
        method: 'PATCH',
        body: value,
      });

      if (!result.ok) return unauthorized(res);

      profile = result.data?.data || null;
    } catch (error) {
      // Accounts created without a profile get one on their first save.
      if (error?.status !== 404) throw error;

      const created = await session.request('/v1/profiles', {
        method: 'POST',
        body: value,
      });

      if (!created.ok) return unauthorized(res);

      profile = created.data?.newProfile || null;
    }

    if (!profile) {
      throw new Error('The API returned an unexpected profile response');
    }

    return res.status(200).json({ ok: true, profile });
  } catch (error) {
    return sendAccountError(
      res,
      error,
      'We could not save your profile. Please try again.'
    );
  }
}
