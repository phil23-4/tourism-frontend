import { requireAdminApi, sendAdminError } from '../../../../../lib/admin-bff.js';
import {
  cancelAdminRestoreRequest,
  decideAdminRestoreRequest,
} from '../../../../../lib/recovery-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['PATCH', 'DELETE'],
  });

  if (!context) return;

  const requestId = firstQuery(req.query.requestId);

  if (req.method === 'DELETE') {
    try {
      const request = await cancelAdminRestoreRequest(
        context.session,
        requestId
      );
      return res.status(200).json({ ok: true, request });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not cancel that restore request. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const request = await decideAdminRestoreRequest(
      context.session,
      requestId,
      {
        status: typeof body.status === 'string' ? body.status : '',
        decisionReason:
          typeof body.decisionReason === 'string'
            ? body.decisionReason
            : '',
      }
    );
    return res.status(200).json({ ok: true, request });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not update that restore request. Please try again.'
    );
  }
}
