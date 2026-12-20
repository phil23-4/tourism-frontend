import {
  allowMethods,
  requireSameOrigin,
  sendUnauthorized,
} from '../../../../lib/server-bff.js';
import { sendAccountError } from '../../../../lib/server-account.js';
import { createServerSession } from '../../../../lib/server-session.js';
import { clearSessionCookies } from '../../../../lib/session.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

function toPublicSession(session) {
  if (!session || typeof session !== 'object') return null;

  const id =
    typeof session.id === 'string' ? session.id : session.id ? String(session.id) : '';

  if (!id) return null;

  return {
    id,
    userAgent: typeof session.userAgent === 'string' ? session.userAgent : null,
    ipAddress: typeof session.ipAddress === 'string' ? session.ipAddress : null,
    createdAt: session.createdAt || null,
    lastUsedAt: session.lastUsedAt || null,
    expiresAt: session.expiresAt || null,
    current: session.current === true,
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET', 'DELETE'])) return;
  if (req.method === 'DELETE' && !requireSameOrigin(req, res)) return;

  if (req.method === 'GET') {
    const session = createServerSession(req, res);

    try {
      const result = await session.request('/v1/auth/sessions');

      if (!result.ok) return sendUnauthorized(res, result.errorCode);

      if (!Array.isArray(result.data?.sessions)) {
        throw new Error('The API returned an unexpected sessions response');
      }

      const sessions = result.data.sessions
        .map(toPublicSession)
        .filter(Boolean);

      return res.status(200).json({ ok: true, sessions });
    } catch (error) {
      return sendAccountError(
        res,
        error,
        'We could not load your active sessions. Please try again.'
      );
    }
  }

  const rawKeepCurrent = firstQuery(req.query?.keepCurrent);
  let keepCurrent = true;

  if (rawKeepCurrent !== undefined && rawKeepCurrent !== null && rawKeepCurrent !== '') {
    if (rawKeepCurrent === true || rawKeepCurrent === 'true') {
      keepCurrent = true;
    } else if (rawKeepCurrent === false || rawKeepCurrent === 'false') {
      keepCurrent = false;
    } else {
      return res.status(400).json({
        ok: false,
        message: 'keepCurrent must be true or false',
      });
    }
  }

  const session = createServerSession(req, res);

  try {
    const result = await session.request(
      `/v1/auth/sessions?keepCurrent=${keepCurrent ? 'true' : 'false'}`,
      { method: 'DELETE' }
    );

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    // Signing out the current session as well makes the local cookies stale.
    if (!keepCurrent) clearSessionCookies(res);

    return res.status(200).json({
      ok: true,
      revoked: Math.max(0, Number(result.data?.revoked) || 0),
    });
  } catch (error) {
    return sendAccountError(
      res,
      error,
      'We could not sign out your other sessions. Please try again.'
    );
  }
}
