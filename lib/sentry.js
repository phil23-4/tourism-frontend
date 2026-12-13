// Sentry ingestion without a client SDK.
//
// Sentry accepts events over its public envelope protocol using the project
// DSN, so the app can report errors without pulling @sentry/nextjs (and its
// build-time CLI) into the bundle. Swap in the official SDK later if source
// maps/de-minification or performance tracing are required.

const SENTRY_CLIENT = 'visit-zimbabwe/1.0';
const MAX_STACK_FRAMES = 30;

export function parseDsn(dsn) {
  if (!dsn || typeof dsn !== 'string') return null;

  try {
    const url = new URL(dsn.trim());

    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

    const publicKey = url.username;
    const segments = url.pathname.split('/').filter(Boolean);
    const projectId = segments[segments.length - 1];

    if (!publicKey || !projectId) return null;

    return {
      publicKey,
      projectId,
      endpoint: `${url.protocol}//${url.host}/api/${projectId}/envelope/`,
      auth: `Sentry sentry_version=7, sentry_key=${publicKey}, sentry_client=${SENTRY_CLIENT}`,
    };
  } catch (error) {
    return null;
  }
}

export function getDsn() {
  return process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN || null;
}

export function getEnvironment() {
  return (
    process.env.NEXT_PUBLIC_ENVIRONMENT ||
    process.env.VERCEL_ENV ||
    process.env.NODE_ENV ||
    'development'
  );
}

export function getRelease() {
  return process.env.NEXT_PUBLIC_RELEASE || process.env.VERCEL_GIT_COMMIT_SHA || undefined;
}

function randomEventId() {
  let id = '';

  for (let index = 0; index < 32; index += 1) {
    id += Math.floor(Math.random() * 16).toString(16);
  }

  return id;
}

function parseStack(stack) {
  if (!stack || typeof stack !== 'string') return undefined;

  const frames = [];

  for (const line of stack.split('\n').slice(1, MAX_STACK_FRAMES + 1)) {
    const match = line.match(/^\s*at\s+(?:(.+?)\s+\()?(.+?):(\d+):(\d+)\)?$/);
    if (!match) continue;

    const [, functionName, filename, lineno, colno] = match;

    frames.push({
      filename,
      function: functionName || undefined,
      lineno: Number(lineno),
      colno: Number(colno),
      in_app: !filename.includes('node_modules'),
    });
  }

  return frames.length > 0 ? { frames: frames.reverse() } : undefined;
}

export function buildSentryEvent(error, context = {}) {
  const eventId = randomEventId();
  const value = error?.message || String(error);

  const event = {
    event_id: eventId,
    timestamp: Date.now() / 1000,
    platform: 'javascript',
    level: context.level || 'error',
    environment: context.environment || getEnvironment(),
    release: context.release || getRelease(),
    logger: 'visit-zimbabwe',
    message: { formatted: value },
    exception: {
      values: [
        {
          type: error?.name || 'Error',
          value,
          stacktrace: parseStack(error?.stack),
        },
      ],
    },
    tags: context.tags || {},
    extra: context.extra || {},
  };

  if (context.url) {
    event.request = { url: String(context.url).slice(0, 500) };
  }

  // Drop undefined values (Sentry rejects them in some fields).
  return JSON.parse(JSON.stringify(event));
}

export function buildEnvelope(event) {
  const header = JSON.stringify({
    event_id: event.event_id,
    sent_at: new Date().toISOString(),
  });
  const item = JSON.stringify({ type: 'event', content_type: 'application/json' });

  return `${header}\n${item}\n${JSON.stringify(event)}\n`;
}

export function sendSentryEvent(event, dsnInfo = parseDsn(getDsn())) {
  if (!dsnInfo || typeof fetch !== 'function') return false;

  try {
    const request = fetch(dsnInfo.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope',
        'X-Sentry-Auth': dsnInfo.auth,
      },
      body: buildEnvelope(event),
      keepalive: true,
    });

    if (request && typeof request.catch === 'function') request.catch(() => {});
    return true;
  } catch (error) {
    return false;
  }
}
