import { captureException } from '../../lib/monitoring.js';
import { createRateLimiter } from '../../lib/rate-limit.js';
import { getClientIp } from '../../lib/request.js';

// Browsers POST CSP violation reports here. Reports are best-effort telemetry,
// so the endpoint always answers 204 and never reflects the payload.
const checkRateLimit = createRateLimiter({ windowMs: 60 * 1000, max: 60 });

function summarize(body) {
  const report = body?.['csp-report'] || body;

  if (!report || typeof report !== 'object') return null;

  return {
    documentUri: String(report['document-uri'] || '').slice(0, 500),
    violatedDirective: String(report['violated-directive'] || '').slice(0, 200),
    blockedUri: String(report['blocked-uri'] || '').slice(0, 500),
    sourceFile: String(report['source-file'] || '').slice(0, 500),
    lineNumber: Number(report['line-number']) || undefined,
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }

  const rate = await checkRateLimit(`csp:${getClientIp(req)}`);

  res.setHeader('Cache-Control', 'no-store');

  if (rate.limited) {
    return res.status(204).end();
  }

  const report = summarize(req.body);

  if (report) {
    captureException(new Error('CSP violation'), { source: 'csp-report', ...report });
  }

  return res.status(204).end();
}
