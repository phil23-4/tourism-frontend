import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  deleteAdminReportView,
  getAdminReportView,
  updateAdminReportView,
} from '../../../../../lib/reports-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

function readBody(req) {
  return req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : {};
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'PATCH', 'DELETE'],
  });

  if (!context) return;

  const viewId = firstQuery(req.query.viewId);

  if (req.method === 'GET') {
    try {
      const view = await getAdminReportView(context.session, viewId);
      return res.status(200).json({ ok: true, view });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load that saved report view. Please try again.'
      );
    }
  }

  if (req.method === 'PATCH') {
    try {
      const view = await updateAdminReportView(
        context.session,
        viewId,
        readBody(req)
      );
      return res.status(200).json({ ok: true, view });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not update that saved report view. Please try again.'
      );
    }
  }

  try {
    await deleteAdminReportView(context.session, viewId);
    return res.status(204).end();
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not delete that saved report view. Please try again.'
    );
  }
}
