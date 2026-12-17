// Production environment validation (pure, so it can be unit tested).
//
// `mode`:
//   strict  — every production requirement must be present (use before deploy)
//   ci      — only build-critical public variables must be present
//   default — report everything, fail on nothing

import { parseDsn } from './sentry.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateUrl(value, { httpsOnly = true } = {}) {
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol)) return 'must be an http(s) URL';
    if (httpsOnly && url.protocol !== 'https:') return 'must use https';
    return null;
  } catch (error) {
    return 'must be a valid URL';
  }
}

function nonEmpty(value) {
  return value.trim().length > 0 ? null : 'must not be empty';
}

const checks = [
  {
    name: 'NEXT_PUBLIC_API_URL',
    group: 'Core',
    required: ['strict', 'ci'],
    check(value) {
      const invalid = validateUrl(value, { httpsOnly: false });
      if (invalid) return invalid;
      if (/\/(?:api\/)?v\d+\/?$/i.test(value)) {
        return 'use the API origin only (remove /v1 or /api/v1)';
      }
      if (value.endsWith('/')) return 'remove the trailing slash';
      return null;
    },
  },
  {
    name: 'NEXT_PUBLIC_SITE_URL',
    group: 'SEO',
    required: ['strict', 'ci'],
    check(value) {
      const invalid = validateUrl(value);
      if (invalid) return invalid;
      if (/localhost|127\.0\.0\.1/i.test(value)) return 'points at localhost';
      if (value.endsWith('/')) return 'remove the trailing slash';
      return null;
    },
  },
  {
    name: 'NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN',
    group: 'Maps',
    required: ['strict'],
    check(value) {
      if (!value.startsWith('pk.')) return 'a public Mapbox token starts with "pk."';
      return null;
    },
  },
  { name: 'SMTP_HOST', group: 'Email', required: ['strict'], check: nonEmpty },
  {
    name: 'SMTP_PORT',
    group: 'Email',
    required: ['strict'],
    check(value) {
      return ['465', '587', '25'].includes(String(value).trim())
        ? null
        : 'expected 465 (TLS), 587 (STARTTLS) or 25';
    },
  },
  { name: 'SMTP_USER', group: 'Email', required: ['strict'], check: nonEmpty },
  { name: 'SMTP_PASS', group: 'Email', required: ['strict'], check: nonEmpty },
  {
    name: 'SMTP_FROM',
    group: 'Email',
    required: ['strict'],
    check(value) {
      if (!value.includes('@')) return 'must contain an email address';
      return null;
    },
  },
  {
    name: 'CONTACT_EMAIL',
    group: 'Email',
    required: ['strict'],
    check(value) {
      return EMAIL.test(value.trim()) ? null : 'must be a valid email address';
    },
  },
  {
    name: 'NEWSLETTER_WEBHOOK_URL',
    group: 'Newsletter',
    required: ['strict'],
    check(value) {
      return validateUrl(value);
    },
  },
  {
    name: 'NEXT_PUBLIC_RELEASE',
    group: 'Observability',
    required: [],
    check(value) {
      return nonEmpty(value);
    },
  },
  {
    name: 'NEXT_PUBLIC_ERROR_REPORT_URL',
    group: 'Observability',
    required: [],
    check(value) {
      return validateUrl(value);
    },
  },
  {
    name: 'NEXT_PUBLIC_ANALYTICS_URL',
    group: 'Observability',
    required: [],
    check(value) {
      return validateUrl(value);
    },
  },
];

function checkSentry(env) {
  const dsn = env.NEXT_PUBLIC_SENTRY_DSN || env.SENTRY_DSN;

  if (!dsn) {
    return {
      name: 'SENTRY_DSN',
      group: 'Observability',
      status: 'warn',
      message: 'not set; errors only go to the console/webhook',
    };
  }

  return {
    name: 'SENTRY_DSN',
    group: 'Observability',
    status: parseDsn(dsn) ? 'ok' : 'error',
    message: parseDsn(dsn) ? 'set' : 'not a valid Sentry DSN',
  };
}

function checkRedis(env) {
  const pairs = [
    ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
    ['KV_REST_API_URL', 'KV_REST_API_TOKEN'],
  ];

  for (const [urlName, tokenName] of pairs) {
    const url = env[urlName];
    const token = env[tokenName];

    if (!url && !token) continue;
    if (!url || !token) {
      return {
        name: 'RATE_LIMIT_REDIS',
        group: 'Rate limiting',
        status: 'error',
        message: `set both ${urlName} and ${tokenName}`,
      };
    }

    const invalid = validateUrl(url);
    if (invalid) {
      return { name: 'RATE_LIMIT_REDIS', group: 'Rate limiting', status: 'error', message: invalid };
    }

    return { name: 'RATE_LIMIT_REDIS', group: 'Rate limiting', status: 'ok', message: `via ${urlName}` };
  }

  return {
    name: 'RATE_LIMIT_REDIS',
    group: 'Rate limiting',
    status: 'warn',
    message: 'not set; limits fall back to per-instance memory',
  };
}

function checkNewsletter(env) {
  if (!env.NEWSLETTER_WEBHOOK_TOKEN) {
    return {
      name: 'NEWSLETTER_WEBHOOK_TOKEN',
      group: 'Newsletter',
      status: 'warn',
      message: 'not set; webhook requests will be sent without an Authorization header',
    };
  }

  return {
    name: 'NEWSLETTER_WEBHOOK_TOKEN',
    group: 'Newsletter',
    status: 'ok',
    message: 'set',
  };
}

export function validateEnv(env = process.env, { mode = 'default' } = {}) {
  const results = [];

  for (const spec of checks) {
    const required = spec.required.includes(mode);
    const value = env[spec.name];

    if (!value) {
      results.push({
        name: spec.name,
        group: spec.group,
        status: required ? 'error' : 'warn',
        message: required ? 'required in this mode' : 'not set (optional in this mode)',
      });
      continue;
    }

    const error = spec.check(value);
    results.push({
      name: spec.name,
      group: spec.group,
      status: error ? 'error' : 'ok',
      message: error || 'set',
    });
  }

  results.push(checkSentry(env));
  results.push(checkRedis(env));
  results.push(checkNewsletter(env));

  const errors = results.filter((result) => result.status === 'error');
  const warnings = results.filter((result) => result.status === 'warn');

  return { results, errors, warnings, ok: errors.length === 0 };
}
