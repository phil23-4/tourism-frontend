import { API_BASE } from '@visit-zimbabwe/shared/api';

// The API runs on a free Render instance that can cold-start for ~20s.
// Keep this above the monitor's own timeout.
const TIMEOUT_MS = Number(process.env.HEALTHCHECK_TIMEOUT_MS || 30000);

async function checkApi() {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}/v1/destinations?limit=1`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    return {
      ok: response.ok,
      status: response.status,
      latencyMs: Date.now() - startedAt,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      latencyMs: Date.now() - startedAt,
      error: error?.name === 'AbortError' ? 'timeout' : 'network',
    };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ status: 'error', message: 'Method not allowed' });
  }

  const api = await checkApi();
  const healthy = api.ok;

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  return res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    uptimeSeconds: Math.round(process.uptime()),
    checks: { api },
    release: process.env.NEXT_PUBLIC_RELEASE || undefined,
    timestamp: new Date().toISOString(),
  });
}
