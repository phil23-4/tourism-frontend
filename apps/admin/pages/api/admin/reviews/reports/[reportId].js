import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import { resolveAdminReviewReport } from '../../../../../lib/review-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['PATCH'] });

  if (!context) return;

  const reportId = firstQuery(req.query.reportId);
  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const result = await resolveAdminReviewReport(
      context.session,
      reportId,
      {
        status: typeof body.status === 'string' ? body.status : '',
        action: typeof body.action === 'string' ? body.action : '',
        resolution:
          typeof body.resolution === 'string' ? body.resolution : '',
      }
    );
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not save that report decision. Please try again.'
    );
  }
}
