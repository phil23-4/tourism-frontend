import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  createAdminReportView,
  listAdminReportViews,
} from '../../../../lib/reports-server.js';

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
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const views = await listAdminReportViews(context.session, {
        reportKey: firstQuery(req.query.reportKey),
      });
      return res.status(200).json({ ok: true, views });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load saved report views. Please try again.'
      );
    }
  }

  try {
    const view = await createAdminReportView(context.session, readBody(req));
    return res.status(201).json({ ok: true, view });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not save that report view. Please try again.'
    );
  }
}
