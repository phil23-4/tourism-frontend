import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  createAdminUser,
  listAdminUsers,
} from '../../../../lib/user-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminUsers(context.session, req.query);
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load people. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const user = await createAdminUser(context.session, {
      username: typeof body.username === 'string' ? body.username : '',
      email: typeof body.email === 'string' ? body.email : '',
      password: typeof body.password === 'string' ? body.password : '',
      role: typeof body.role === 'string' ? body.role : '',
    });
    return res.status(201).json({ ok: true, user });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not create that person. Please try again.'
    );
  }
}
