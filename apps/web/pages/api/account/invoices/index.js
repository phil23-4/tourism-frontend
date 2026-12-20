import {
  filterInvoiceQuery,
  validateInvoiceListQuery,
} from '../../../../lib/invoices.js';
import { createServerSession } from '../../../../lib/server-session.js';
import { sendInvoiceError } from '../../../../lib/invoice-server.js';
import { allowMethods, sendUnauthorized } from '../../../../lib/server-bff.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET'])) return;

  const query = validateInvoiceListQuery(req.query || {});

  if (!query.valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(query.errors)[0] || 'Check the invoice filters.',
      errors: query.errors,
    });
  }

  const session = createServerSession(req, res);

  try {
    const result = await session.request(
      `/v1/users/me/invoices${filterInvoiceQuery(query.value)}`
    );

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    return res.status(200).json({
      ok: true,
      invoices: result.data?.invoices || null,
    });
  } catch (error) {
    return sendInvoiceError(
      res,
      error,
      'We could not load your invoices. Please try again.'
    );
  }
}
