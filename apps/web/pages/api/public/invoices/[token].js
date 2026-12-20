import { apiRequest } from '@visit-zimbabwe/shared/api';
import {
  normalizeShareToken,
  redactPublicInvoice,
} from '../../../../lib/invoices.js';
import { sendPublicInvoiceError } from '../../../../lib/invoice-server.js';
import { allowMethods } from '../../../../lib/server-bff.js';

// Unauthenticated same-origin bridge for the public invoice view. It never
// reads the session cookie, never echoes the token and never caches the result.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');

  if (!allowMethods(req, res, ['GET'])) return;

  const rawToken = Array.isArray(req.query?.token)
    ? req.query.token[0]
    : req.query?.token;
  const token = normalizeShareToken(rawToken);

  if (!token) {
    return res.status(400).json({
      ok: false,
      message: 'This invoice link is not valid.',
    });
  }

  try {
    const data = await apiRequest(
      `/v1/public/invoices/${encodeURIComponent(token)}`
    );

    return res.status(200).json({
      ok: true,
      invoice: redactPublicInvoice(data?.invoice),
      share: { expiresAt: data?.share?.expiresAt ?? null },
    });
  } catch (error) {
    return sendPublicInvoiceError(res, error);
  }
}
