// BFF error mapping for traveller invoice routes. Account routes can lean on
// sendAccountError, but its 404 copy ("account") is wrong for an invoice and a
// missing share link must read the same whether it expired, was revoked or
// never existed.

import { captureException } from './monitoring.js';
import { sendAccountError } from './server-account.js';

export function sendInvoiceError(
  res,
  error,
  fallback = 'We could not complete that invoice request. Please try again.'
) {
  const errorCode = typeof error?.errorCode === 'string' ? error.errorCode : '';

  if (errorCode === 'INVOICE_NOT_FOUND') {
    return res.status(404).json({
      ok: false,
      errorCode,
      message: 'We could not find that invoice.',
    });
  }

  if (errorCode === 'INVOICE_SHARE_NOT_FOUND') {
    return res.status(404).json({
      ok: false,
      errorCode,
      message: 'That invoice share link is no longer available.',
    });
  }

  if (errorCode === 'IDEMPOTENCY_KEY_REUSED') {
    return res.status(409).json({
      ok: false,
      errorCode,
      message:
        'That request was already used for a different link. Reload and try again.',
    });
  }

  if (errorCode === 'IDEMPOTENCY_IN_PROGRESS') {
    return res.status(409).json({
      ok: false,
      errorCode,
      message: 'That link is still being created. Wait a moment and refresh.',
    });
  }

  return sendAccountError(res, error, fallback);
}

// Public invoice errors must never echo the token or an upstream URL (network
// errors from apiRequest embed the request URL, which contains the token).
export function sendPublicInvoiceError(res, error) {
  const status = Number.isInteger(error?.status) ? error.status : 0;
  const errorCode = typeof error?.errorCode === 'string' ? error.errorCode : '';

  if (status === 404 || errorCode === 'INVOICE_SHARE_NOT_FOUND') {
    return res.status(404).json({
      ok: false,
      errorCode: 'INVOICE_SHARE_NOT_FOUND',
      message: 'This invoice link is no longer available.',
    });
  }

  if (status === 400) {
    return res.status(400).json({
      ok: false,
      message: 'This invoice link is not valid.',
    });
  }

  if (status === 429) {
    return res.status(429).json({
      ok: false,
      message: 'Too many requests. Please try again shortly.',
    });
  }

  const safeError = new Error('Public invoice request failed');
  safeError.name = error?.name || 'Error';
  safeError.status = status || undefined;
  safeError.errorCode = errorCode || undefined;
  captureException(safeError, { route: 'public-invoice' });

  return res.status(502).json({
    ok: false,
    message: 'We could not load this invoice. Please try again.',
  });
}
