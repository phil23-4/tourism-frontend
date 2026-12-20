import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  getAdminSecurityPolicy,
  updateAdminSecurityPolicy,
} from '../../../../lib/security-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'PATCH'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const policy = await getAdminSecurityPolicy(context.session);
      return res.status(200).json({ ok: true, policy });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load the security policy. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const result = await updateAdminSecurityPolicy(context.session, body);
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not save the security policy. Please try again.'
    );
  }
}
