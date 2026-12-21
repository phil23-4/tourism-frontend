import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { getAdminDeletionBatch } from '../../../../../lib/deletion-batches-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const result = await getAdminDeletionBatch(
      context.session,
      firstQuery(req.query?.batchId)
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that deletion batch. Please try again.'
    );
  }
}
