import {
  allowMethods,
  requireSameOrigin,
  sendUnauthorized,
} from '../../../../lib/server-bff.js';
import { sendAccountError } from '../../../../lib/server-account.js';
import { createServerSession } from '../../../../lib/server-session.js';

const OBJECT_ID = /^[0-9a-f]{24}$/i;

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['DELETE'])) return;
  if (!requireSameOrigin(req, res)) return;

  const sessionId = firstQuery(req.query?.sessionId);

  if (typeof sessionId !== 'string' || !OBJECT_ID.test(sessionId)) {
    return res.status(400).json({
      ok: false,
      message: 'That session reference is not valid.',
    });
  }

  const session = createServerSession(req, res);

  try {
    const result = await session.request(
      `/v1/auth/sessions/${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' }
    );

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    return res.status(200).json({ ok: true });
  } catch (error) {
    if (error?.status === 404 || error?.errorCode === 'SESSION_NOT_FOUND') {
      return res.status(404).json({
        ok: false,
        message: 'That session has already ended or could not be found.',
        errorCode: 'SESSION_NOT_FOUND',
      });
    }

    return sendAccountError(
      res,
      error,
      'We could not sign out that session. Please try again.'
    );
  }
}
