import { createServerSession } from '../../../lib/server-session.js';
import { sendAccountError } from '../../../lib/server-account.js';
import { clearSessionCookies } from '../../../lib/session.js';
import {
  allowMethods,
  requireSameOrigin,
  sendUnauthorized,
} from '../../../lib/server-bff.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;

  const session = createServerSession(req, res);

  try {
    const result = await session.request('/v1/users/deactivate', { method: 'POST' });

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    clearSessionCookies(res);
    return res.status(200).json({ ok: true });
  } catch (error) {
    return sendAccountError(
      res,
      error,
      'We could not deactivate your account. Please try again.'
    );
  }
}
