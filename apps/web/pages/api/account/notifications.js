import { validateNotificationPreferences } from '../../../lib/notifications.js';
import { createServerSession } from '../../../lib/server-session.js';
import { sendAccountError } from '../../../lib/server-account.js';
import { allowMethods, requireSameOrigin, sendUnauthorized } from '../../../lib/server-bff.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET', 'PATCH'])) return;
  if (req.method === 'PATCH' && !requireSameOrigin(req, res)) return;

  const session = createServerSession(req, res);

  if (req.method === 'GET') {
    try {
      const result = await session.request('/v1/notifications/preferences');

      if (!result.ok) return sendUnauthorized(res, result.errorCode);

      return res.status(200).json({
        ok: true,
        preferences: result.data?.preferences || {},
      });
    } catch (error) {
      return sendAccountError(
        res,
        error,
        'We could not load your notification preferences. Please try again.'
      );
    }
  }

  const body = req.body && typeof req.body === 'object' ? req.body : null;
  const { valid, errors, value } = validateNotificationPreferences(body || {});

  if (!valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(errors)[0] || 'Check your notification preferences.',
      errors,
    });
  }

  try {
    const result = await session.request('/v1/notifications/preferences', {
      method: 'PATCH',
      body: value,
    });

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    return res.status(200).json({
      ok: true,
      preferences: result.data?.preferences || value,
    });
  } catch (error) {
    return sendAccountError(
      res,
      error,
      'We could not save your notification preferences. Please try again.'
    );
  }
}
