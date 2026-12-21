import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { cancelAdminBulkOperation } from '../../../../../lib/bulk-operations-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const result = await cancelAdminBulkOperation(
      context.session,
      firstQuery(req.query?.operationId),
      { reason: typeof body.reason === 'string' ? body.reason : '' }
    );
    return res.status(202).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not cancel that operation. Please try again.'
    );
  }
}
