import { isObjectId } from '../../../../../../lib/ids.js';
import {
  readIdempotencyKeyHeader,
  validateShareLinkInput,
} from '../../../../../../lib/invoices.js';
import { createServerSession } from '../../../../../../lib/server-session.js';
import { sendInvoiceError } from '../../../../../../lib/invoice-server.js';
import {
  allowMethods,
  requireSameOrigin,
  sendUnauthorized,
} from '../../../../../../lib/server-bff.js';

function readBody(body) {
  if (body === undefined || body === null) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch (error) {
      return null;
    }
  }
  return body;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['GET', 'POST'])) return;
  if (req.method === 'POST' && !requireSameOrigin(req, res)) return;

  const rawId = Array.isArray(req.query?.invoiceId)
    ? req.query.invoiceId[0]
    : req.query?.invoiceId;
  const invoiceId = typeof rawId === 'string' ? rawId : '';

  if (!isObjectId(invoiceId)) {
    return res.status(400).json({ ok: false, message: 'Invalid invoice id.' });
  }

  const shareLinksPath = `/v1/users/me/invoices/${invoiceId}/share-links`;
  const session = createServerSession(req, res);

  if (req.method === 'GET') {
    try {
      const result = await session.request(shareLinksPath);

      if (!result.ok) return sendUnauthorized(res, result.errorCode);

      return res.status(200).json({
        ok: true,
        results: result.data?.results || [],
      });
    } catch (error) {
      return sendInvoiceError(
        res,
        error,
        'We could not load the share links for this invoice. Please try again.'
      );
    }
  }

  const input = validateShareLinkInput(readBody(req.body));

  if (!input.valid) {
    return res.status(400).json({
      ok: false,
      message: Object.values(input.errors)[0] || 'Check the link expiry.',
      errors: input.errors,
    });
  }

  const idempotencyKey = readIdempotencyKeyHeader(req.headers || {});

  if (idempotencyKey.present && !idempotencyKey.valid) {
    return res.status(400).json({
      ok: false,
      errorCode: 'IDEMPOTENCY_KEY_INVALID',
      message: 'The request key was not valid. Please try creating the link again.',
    });
  }

  try {
    // Forward only the one-time Idempotency-Key. No other client header is
    // passed through to the API.
    const options = { method: 'POST', body: input.value };
    if (idempotencyKey.valid && idempotencyKey.value) {
      options.headers = { 'Idempotency-Key': idempotencyKey.value };
    }

    const result = await session.request(shareLinksPath, options);

    if (!result.ok) return sendUnauthorized(res, result.errorCode);

    return res.status(201).json({
      ok: true,
      shareLink: result.data?.shareLink || null,
    });
  } catch (error) {
    return sendInvoiceError(
      res,
      error,
      'We could not create the share link. Please try again.'
    );
  }
}
