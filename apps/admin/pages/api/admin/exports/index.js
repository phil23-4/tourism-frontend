import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  createAdminExport,
  listAdminExports,
} from '../../../../lib/exports-server.js';

function readIdempotencyKey(req) {
  const header = req.headers?.['idempotency-key'];
  return Array.isArray(header) ? header[0] : header;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminExports(context.session, req.query || {});
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load exports. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const exportJob = await createAdminExport(context.session, body, {
      idempotencyKey: readIdempotencyKey(req),
    });
    return res.status(202).json({ ok: true, exportJob });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not start that export. Please try again.'
    );
  }
}
