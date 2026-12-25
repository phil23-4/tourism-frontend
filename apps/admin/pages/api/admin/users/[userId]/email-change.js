import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { requestAdminUserEmailChange } from '../../../../../lib/user-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const userId = firstQuery(req.query.userId);
  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const pending = await requestAdminUserEmailChange(
      context.session,
      userId,
      body
    );

    return res.status(202).json({ ok: true, ...pending });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not request that email change. Please try again.'
    );
  }
}
