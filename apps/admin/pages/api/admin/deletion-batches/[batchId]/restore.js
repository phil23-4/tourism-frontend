import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { requestAdminDeletionBatchAction } from '../../../../../lib/deletion-batches-server.js';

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
    const operation = await requestAdminDeletionBatchAction(
      context.session,
      firstQuery(req.query?.batchId),
      'restore',
      { reason: typeof body.reason === 'string' ? body.reason : '' }
    );
    return res.status(202).json({ ok: true, operation });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not request a restore for that batch. Please try again.'
    );
  }
}
