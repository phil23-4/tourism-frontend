import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  createAdminBulkOperation,
  listAdminBulkOperations,
} from '../../../../lib/bulk-operations-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminBulkOperations(
        context.session,
        req.query
      );
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load bulk operations. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const result = await createAdminBulkOperation(context.session, body);

    return res.status(result.preview ? 200 : 202).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not start that bulk operation. Please try again.'
    );
  }
}
