import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  createAdminDepositSchedule,
  listAdminDepositSchedules,
} from '../../../../lib/deposit-schedules-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminDepositSchedules(
        context.session,
        req.query
      );
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load deposit schedules. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const schedule = await createAdminDepositSchedule(context.session, {
      booking: typeof body.booking === 'string' ? body.booking : '',
      depositPercentage: body.depositPercentage,
      balanceDueAt:
        typeof body.balanceDueAt === 'string' ? body.balanceDueAt : '',
    });
    return res.status(201).json({ ok: true, schedule });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not create that deposit schedule. Please try again.'
    );
  }
}
