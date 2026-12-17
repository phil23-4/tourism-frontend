import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  createAdminRestoreRequest,
  listAdminRestoreRequests,
} from '../../../../lib/recovery-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminRestoreRequests(
        context.session,
        req.query
      );
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load restore requests. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const request = await createAdminRestoreRequest(context.session, {
      resourceType:
        typeof body.resourceType === 'string' ? body.resourceType : '',
      resourceId: typeof body.resourceId === 'string' ? body.resourceId : '',
      reason: typeof body.reason === 'string' ? body.reason : '',
    });
    return res.status(201).json({ ok: true, request });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not create that restore request. Please try again.'
    );
  }
}
