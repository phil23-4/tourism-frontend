import { requireAdminApi, sendAdminError } from '../../../../../../lib/admin-bff.js';
import {
  getAdminDeletedResource,
  purgeAdminDeletedResource,
} from '../../../../../../lib/recovery-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'DELETE'],
  });

  if (!context) return;

  const resourceType = firstQuery(req.query.resourceType);
  const id = firstQuery(req.query.id);

  if (req.method === 'DELETE') {
    try {
      const result = await purgeAdminDeletedResource(
        context.session,
        resourceType,
        id
      );
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not purge that record. Please try again.'
      );
    }
  }

  try {
    const resource = await getAdminDeletedResource(
      context.session,
      resourceType,
      id
    );
    return res.status(200).json({ ok: true, resource });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that deleted record. Please try again.'
    );
  }
}
