import { allowMethods, requireSameOrigin } from '../../../../lib/server-bff.js';
import {
  hasSupportSession,
  requestSupportApi,
  sendSupportError,
  supportError,
} from '../../../../lib/support-server.js';
import { validateSupportIntake } from '../../../../lib/support.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
  const signedIn = hasSupportSession(req);
  const input = validateSupportIntake(body, { signedIn });

  if (!input.valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(input.errors)[0],
      errors: input.errors,
    });
  }

  try {
    // `input.value` is built from the whitelist only: subject, category,
    // message, name, email (guests only) and phone.
    const payload = await requestSupportApi(req, res, '/v1/support/tickets', {
      method: 'POST',
      body: input.value,
    });

    if (!payload?.ticket) {
      throw supportError(502, 'The API returned an unexpected support response');
    }

    const response = { ok: true, ticket: payload.ticket };

    // Guests receive a one-time receipt token that unlocks the thread. The
    // API omits both fields for signed-in users.
    if (typeof payload.accessToken === 'string') {
      response.accessToken = payload.accessToken;
      response.accessTokenExpiresAt = payload.accessTokenExpiresAt || null;
    }

    return res.status(201).json(response);
  } catch (error) {
    return sendSupportError(
      res,
      error,
      'We could not send your support request. Please try again.'
    );
  }
}
