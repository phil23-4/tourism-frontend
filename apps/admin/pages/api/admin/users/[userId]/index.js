import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  deleteAdminUser,
  getAdminUser,
  updateAdminUser,
} from '../../../../../lib/user-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'PATCH', 'DELETE'],
  });

  if (!context) return;

  const userId = firstQuery(req.query.userId);

  if (req.method === 'GET') {
    try {
      const user = await getAdminUser(context.session, userId);
      return res.status(200).json({ ok: true, user });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load that person. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  if (req.method === 'PATCH') {
    const input = {};

    if (typeof body.username === 'string') input.username = body.username;
    if (typeof body.email === 'string') input.email = body.email;

    try {
      const user = await updateAdminUser(context.session, userId, input);
      return res.status(200).json({ ok: true, user });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not update that person. Please try again.'
      );
    }
  }

  try {
    const result = await deleteAdminUser(context.session, userId, {
      reason: typeof body.reason === 'string' ? body.reason : '',
    });
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not delete that person. Please try again.'
    );
  }
}
