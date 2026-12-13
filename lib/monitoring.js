// Lightweight error/vitals reporting.
//
// No vendor SDK is bundled: a Sentry DSN (SENTRY_DSN /
// NEXT_PUBLIC_SENTRY_DSN) sends events over Sentry's envelope protocol;
// NEXT_PUBLIC_ERROR_REPORT_URL is a generic webhook fallback and
// NEXT_PUBLIC_ANALYTICS_URL receives Web Vitals. Reporting must never throw
// or block rendering.

import { buildSentryEvent, getDsn, parseDsn, sendSentryEvent } from './sentry.js';
import { analyticsAllowed } from './consent.js';

const IS_TEST = () => process.env.NODE_ENV === 'test';

export function captureException(error, context = {}) {
  const payload = {
    level: 'error',
    name: error?.name || 'Error',
    message: error?.message || String(error),
    stack: error?.stack,
    timestamp: new Date().toISOString(),
    release: process.env.NEXT_PUBLIC_RELEASE || undefined,
    ...context,
  };

  if (typeof window !== 'undefined') {
    payload.url = window.location.href;
    payload.userAgent = window.navigator?.userAgent;
  }

  if (!IS_TEST()) {
    // eslint-disable-next-line no-console
    console.error('[monitoring]', JSON.stringify(payload));
  }

  // Respect the cookie choice: "essential only" keeps errors in the local
  // console and sends nothing to Sentry/webhooks.
  if (!analyticsAllowed()) return payload;

  // Prefer Sentry when a DSN is configured; otherwise fall back to the generic
  // webhook (or console logging only).
  const sentry = parseDsn(getDsn());

  if (sentry) {
    sendSentryEvent(
      buildSentryEvent(error, {
        tags: {
          source: context.source,
          route: context.route,
        },
        extra: context,
        url: payload.url,
      }),
      sentry
    );
  } else {
    send(payload, process.env.NEXT_PUBLIC_ERROR_REPORT_URL);
  }

  return payload;
}

export function reportWebVitals(metric) {
  if (!metric || typeof metric !== 'object') return null;

  const payload = {
    type: 'web-vital',
    name: metric.name,
    value: metric.value,
    id: metric.id,
    rating: metric.rating,
    timestamp: new Date().toISOString(),
  };

  if (process.env.NODE_ENV === 'development' && !IS_TEST()) {
    // eslint-disable-next-line no-console
    console.info('[web-vitals]', payload.name, payload.value);
  }

  if (analyticsAllowed()) {
    send(payload, process.env.NEXT_PUBLIC_ANALYTICS_URL, true);
  }
  return payload;
}

function send(payload, endpoint, keepalive = false) {
  if (!endpoint || typeof fetch !== 'function') return;

  try {
    const request = fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive,
    });

    // Swallow network failures: reporting is best-effort.
    if (request && typeof request.catch === 'function') request.catch(() => {});
  } catch (error) {
    // Never let telemetry break the page.
  }
}
