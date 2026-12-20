import { isObjectId } from '../../../../../../lib/ids.js';
import { createServerSession } from '../../../../../../lib/server-session.js';
import { sendInvoiceError } from '../../../../../../lib/invoice-server.js';
import {
  allowMethods,
  requireSameOrigin,
  sendUnauthorized,
} from '../../../../../../lib/server-bff.js';

function param(value) {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === 'string' ? raw : '';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['DELETE'])) return;
  if (!requireSameOrigin(req, res)) return;

  const invoiceId = param(req.query?.invoiceId);
  const shareId = param(req.query?.shareId);

  if (!isObjectId(invoiceId) || !isObjectId(shareId)) {
    return res
      .status(400)
      .json({ ok: false, message: 'Invalid invoice or share link id.' });
  }

  const session = createServerSession(req, res);

  try {
    const result = await session.request(
      `/v1/users/me/invoices/${invoiceId}/share-links/${shareId}`,
      { method: 'DELETE' }
    );

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    return res.status(204).end();
  } catch (error) {
    return sendInvoiceError(
      res,
      error,
      'We could not revoke that share link. Please try again.'
    );
  }
}
