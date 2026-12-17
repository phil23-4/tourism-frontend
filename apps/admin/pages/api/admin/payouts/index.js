import { requireAdminApi, sendAdminError } from '../../../../lib/admin-bff.js';
import {
  createAdminPayout,
  listAdminPayouts,
} from '../../../../lib/finance-server.js';

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, {
    methods: ['GET', 'POST'],
  });

  if (!context) return;

  if (req.method === 'GET') {
    try {
      const result = await listAdminPayouts(context.session, req.query);
      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return sendAdminError(
        res,
        error,
        'We could not load payouts. Please try again.'
      );
    }
  }

  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};

  try {
    const payout = await createAdminPayout(context.session, {
      recipient: typeof body.recipient === 'string' ? body.recipient : '',
      amountMinor:
        body.amountMinor === undefined ? undefined : body.amountMinor,
      currency: typeof body.currency === 'string' ? body.currency : '',
      provider: typeof body.provider === 'string' ? body.provider : '',
      providerAccountId:
        typeof body.providerAccountId === 'string'
          ? body.providerAccountId
          : '',
      booking: typeof body.booking === 'string' ? body.booking : '',
      reference: typeof body.reference === 'string' ? body.reference : '',
      notes: typeof body.notes === 'string' ? body.notes : '',
    });
    return res.status(201).json({ ok: true, payout });
  } catch (error) {
    return sendAdminError(
      res,
      error,
      'We could not create that payout. Please try again.'
    );
  }
}
