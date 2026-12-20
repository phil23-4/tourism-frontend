import { validateAccountInput } from '../../../lib/account.js';
import { isSameOriginRequest } from '../../../lib/request.js';
import { sendAccountError } from '../../../lib/server-account.js';
import { sendUnauthorized } from '../../../lib/server-bff.js';
import { createServerSession } from '../../../lib/server-session.js';
import {
  appendSessionCookies,
  clearSessionCookies,
  toPublicUser,
} from '../../../lib/session.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET' && req.method !== 'PATCH' && req.method !== 'DELETE') {
    res.setHeader('Allow', 'GET, PATCH, DELETE');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  if (req.method !== 'GET' && !isSameOriginRequest(req)) {
    return res.status(403).json({ ok: false, message: 'Cross-origin request refused' });
  }

  const session = createServerSession(req, res);

  if (req.method === 'GET') {
    try {
      const userResult = await session.request('/v1/users/me');

      if (!userResult.ok) return sendUnauthorized(res, userResult.errorCode);

      const user = userResult.data?.user;

      if (!user?.id) {
        throw new Error('The API returned an unexpected account response');
      }

      let profile = null;

      try {
        const profileResult = await session.request('/v1/profiles/me');

        if (!profileResult.ok) {
          return sendUnauthorized(res, profileResult.errorCode);
        }

        profile = profileResult.data?.data || null;
      } catch (error) {
        // A brand-new account may not have a profile record yet. The page
        // creates one on the first save.
        if (error?.status !== 404) throw error;
      }

      return res.status(200).json({ ok: true, user, profile });
    } catch (error) {
      return sendAccountError(
        res,
        error,
        'We could not load your account. Please try again.'
      );
    }
  }

  if (req.method === 'DELETE') {
    try {
      let userId = session.user?.id;

      if (!userId) {
        const me = await session.request('/v1/users/me');

        if (!me.ok) return sendUnauthorized(res, me.errorCode);

        userId = me.data?.user?.id;
      }

      if (!userId) {
        throw new Error('Could not resolve the signed-in user');
      }

      const result = await session.request(
        `/v1/users/${encodeURIComponent(userId)}`,
        {
          method: 'DELETE',
          body: { reason: 'Deleted by the account owner from account settings' },
        }
      );

      if (!result.ok) return sendUnauthorized(res, result.errorCode);

      clearSessionCookies(res);
      return res.status(200).json({ ok: true });
    } catch (error) {
      return sendAccountError(
        res,
        error,
        'We could not delete your account. Please try again.'
      );
    }
  }

  const body = req.body && typeof req.body === 'object' ? req.body : null;

  if (!body) {
    return res.status(400).json({ ok: false, message: 'Invalid request body' });
  }

  const { valid, errors, value } = validateAccountInput(body);

  if (!valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(errors)[0] || 'Check your details and try again.',
      errors,
    });
  }

  try {
    let userId = session.user?.id;

    if (!userId) {
      const me = await session.request('/v1/users/me');

      if (!me.ok) return sendUnauthorized(res, me.errorCode);

      userId = me.data?.user?.id;
    }

    if (!userId) {
      throw new Error('Could not resolve the signed-in user');
    }

    // The API lets a user update only their own record; it checks the token's
    // subject against the id in the URL.
    const result = await session.request(
      `/v1/users/${encodeURIComponent(userId)}`,
      { method: 'PATCH', body: value }
    );

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    const updated = toPublicUser(result.data?.user || result.data);

    if (!updated) {
      throw new Error('The API returned an unexpected account update response');
    }

    appendSessionCookies(res, { user: updated });

    return res.status(200).json({ ok: true, user: updated });
  } catch (error) {
    return sendAccountError(
      res,
      error,
      'We could not update your account. Please try again.'
    );
  }
}
