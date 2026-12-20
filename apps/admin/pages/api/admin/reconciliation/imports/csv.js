import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  importAdminReconciliationCsv,
  readAdminReconciliationCsvMultipart,
} from '../../../../../lib/reconciliation-server.js';

// The CSV upload arrives as multipart/form-data, so Next's JSON body parser
// must stay off and the raw request is read by
// readAdminReconciliationCsvMultipart.
export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['POST'] });

  if (!context) return;

  try {
    const formData = await readAdminReconciliationCsvMultipart(req);
    const report = await importAdminReconciliationCsv(
      context.session,
      formData,
      req.headers?.['idempotency-key']
    );
    return res.status(201).json({ ok: true, report });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not import that CSV settlement report. Please try again.'
    );
  }
}
