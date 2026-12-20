import { isObjectId } from '../../../../../lib/ids.js';
import { createServerSession } from '../../../../../lib/server-session.js';
import { sendInvoiceError } from '../../../../../lib/invoice-server.js';
import { allowMethods, sendUnauthorized } from '../../../../../lib/server-bff.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET'])) return;

  const rawId = Array.isArray(req.query?.invoiceId)
    ? req.query.invoiceId[0]
    : req.query?.invoiceId;
  const invoiceId = typeof rawId === 'string' ? rawId : '';

  if (!isObjectId(invoiceId)) {
    return res.status(400).json({ ok: false, message: 'Invalid invoice id.' });
  }

  const session = createServerSession(req, res);

  try {
    const result = await session.request(`/v1/users/me/invoices/${invoiceId}`);

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    return res.status(200).json({
      ok: true,
      invoice: result.data?.invoice || null,
    });
  } catch (error) {
    return sendInvoiceError(
      res,
      error,
      'We could not load that invoice. Please try again.'
    );
  }
}
