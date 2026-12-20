import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import { getAdminDepositSchedule } from '../../../../lib/deposit-schedules-server.js';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  const scheduleId = firstQuery(req.query.scheduleId);

  try {
    const schedule = await getAdminDepositSchedule(
      context.session,
      scheduleId
    );
    return res.status(200).json({ ok: true, schedule });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not load that deposit schedule. Please try again.'
    );
  }
}
