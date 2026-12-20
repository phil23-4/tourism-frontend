import { Readable } from 'node:stream';
import { requireAdminApi, sendAdminError } from '../../../../../../lib/admin-bff.js';
import {
  accountingDownloadHeaders,
  downloadAdminAccountingExport,
} from '../../../../../../lib/accounting-exports-server.js';

// Generated exports can exceed the default API route response limit, so this
// route streams the upstream response instead of buffering it.
export const config = { api: { responseLimit: false } };

const DOWNLOAD_FALLBACK =
  'We could not download that export. Please try again.';

async function proxyUpstreamError(res, response) {
  const contentType = response.headers?.get?.('content-type') || '';

  if (contentType.includes('application/json')) {
    let payload = null;

    try {
      payload = await response.json();
    } catch (error) {
      payload = null;
    }

    if (payload && typeof payload === 'object') {
      const message =
        typeof payload.message === 'string' && payload.message
          ? payload.message
          : 'The export could not be downloaded.';
      const errorCode =
        typeof payload.errorCode === 'string' && payload.errorCode
          ? payload.errorCode
          : undefined;
      const errors =
        payload.errors && typeof payload.errors === 'object'
          ? payload.errors
          : undefined;

      return res.status(response.status).json({
        ok: false,
        message,
        ...(errorCode ? { errorCode } : {}),
        ...(errors ? { errors } : {}),
      });
    }
  }

  return res.status(response.status).json({
    ok: false,
    message: DOWNLOAD_FALLBACK,
  });
}

export default async function handler(req, res) {
  const context = await requireAdminApi(req, res, { methods: ['GET'] });

  if (!context) return;

  let upstream;

  try {
    upstream = await downloadAdminAccountingExport(
      context.session,
      req.query?.exportId
    );
  } catch (error) {
    return sendAdminError(res, error, DOWNLOAD_FALLBACK);
  }

  // Surface the API's JSON error (for example EXPORT_NOT_READY 409 or
  // EXPORT_EXPIRED 410) with its original status and errorCode.
  if (!upstream.ok) {
    return proxyUpstreamError(res, upstream);
  }

  for (const [name, value] of Object.entries(
    accountingDownloadHeaders(upstream)
  )) {
    res.setHeader(name, value);
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  if (!upstream.body) {
    const buffer = Buffer.from(await upstream.arrayBuffer());

    if (!upstream.headers?.get?.('content-length')) {
      res.setHeader('Content-Length', String(buffer.length));
    }

    res.status(upstream.status);
    res.end(buffer);
    return;
  }

  // Pipe the upstream bytes through untouched: never parse or buffer a
  // successful download (CSV or JSONL) as JSON.
  res.status(upstream.status);

  const stream = Readable.fromWeb(upstream.body);

  await new Promise((resolve) => {
    const finish = () => resolve();

    stream.once('error', () => {
      if (!res.writableEnded) res.destroy();
      finish();
    });
    res.once('error', finish);
    res.once('close', finish);
    res.once('finish', finish);
    stream.pipe(res);
  });
}
