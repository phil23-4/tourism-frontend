import { requireAdminApi, sendAdminError } from '../../../lib/admin-bff.js';
import { getAdminOperationalOverview } from '../../../lib/overview-server.js';

// Permission-filtered operational counters. The API returns 403
// PERMISSION_DENIED when the caller may not read any facet; sendAdminError
// preserves that status and code so the page can explain it rather than
// rendering zero counters.
export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  try {
    const result = await getAdminOperationalOverview(context.session);
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load the operational overview. Please try again.'
    );
  }
}
