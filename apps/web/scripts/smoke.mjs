#!/usr/bin/env node
// Dependency-free HTTP smoke test.
//
// Boots the production build with `next start`, checks the routes that must
// work for a release, verifies the security headers, then shuts the server
// down. Run `npm run build` first (CI does).

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const PORT = process.env.SMOKE_PORT || '3311';
const BASE_URL = `http://127.0.0.1:${PORT}`;
const STARTUP_TIMEOUT_MS = 60_000;

const ROUTES = [
  { path: '/', statuses: [200] },
  { path: '/attractions', statuses: [200] },
  { path: '/tours', statuses: [200] },
  { path: '/login', statuses: [200] },
  { path: '/mfa-setup', statuses: [200] },
  { path: '/signup', statuses: [200] },
  { path: '/forgot-password', statuses: [200] },
  { path: '/reset-password', statuses: [200] },
  { path: '/verify-email', statuses: [200] },
  { path: '/email-change/confirm', statuses: [200] },
  { path: '/restore-account', statuses: [200] },
  { path: '/contact', statuses: [200] },
  { path: '/support', statuses: [200], contains: ['Support centre'] },
  { path: '/gift-cards', statuses: [200], contains: ['Gift cards'] },
  { path: '/gift-cards/balance', statuses: [200], contains: ['Gift cards'] },
  { path: '/gift-cards/orders/000000000000000000000001', statuses: [200], contains: ['Gift card order'] },
  { path: '/support/tickets/000000000000000000000001', statuses: [200], contains: ['Support'] },
  { path: '/invoice/smoke-test-token', statuses: [200], contains: ['Shared invoice'] },
  { path: '/plan', statuses: [200] },
  { path: '/saved', statuses: [200] },
  { path: '/terms', statuses: [200] },
  { path: '/privacy', statuses: [200] },
  { path: '/cookies', statuses: [200] },
  { path: '/meet-in-zim', statuses: [200] },
  { path: '/robots.txt', statuses: [200], contains: ['Sitemap:', 'Disallow: /api/'] },
  { path: '/sitemap.xml', statuses: [200], contains: ['<urlset', '/attractions/'] },
  { path: '/api/health', statuses: [200, 503], json: true },
  { path: '/api/search?q=victoria', statuses: [200], contains: ['"attractions"'] },
  { path: '/api/session', statuses: [200] },
  { path: '/api/session/login', statuses: [405] },
  { path: '/api/session/mfa/verify', statuses: [405] },
  { path: '/api/session/mfa/status', statuses: [401] },
  { path: '/api/session/mfa/disable', statuses: [405] },
  { path: '/api/session/mfa/recovery-codes', statuses: [405] },
  { path: '/api/account/sessions', statuses: [401] },
  { path: '/api/reviews', statuses: [405] },
  { path: '/api/reviews/mine', statuses: [401] },
  { path: '/api/account/announcements', statuses: [401] },
  { path: '/api/account/invoices', statuses: [401] },
  { path: '/api/account/email-change', statuses: [401] },
  { path: '/api/auth/email-change/confirm', statuses: [405] },
  { path: '/api/reviews/eligibility?type=invalid&id=x', statuses: [400] },
  { path: '/api/bookings', statuses: [401] },
  { path: '/api/bookings/000000000000000000000001/payment-schedule', statuses: [401] },
  { path: '/api/payments?booking=000000000000000000000001', statuses: [401] },
  { path: '/api/payments/000000000000000000000001', statuses: [401] },
  { path: '/api/payments/000000000000000000000001/sync', statuses: [405] },
  { path: '/api/payments/000000000000000000000001/cancel', statuses: [405] },
  { path: '/api/support/tickets', statuses: [405] },
  { path: '/api/gift-cards/products', statuses: [200, 502] },
  { path: '/api/gift-cards/orders', statuses: [405] },
  { path: '/api/gift-cards/balance', statuses: [405] },
  { path: '/api/bookings/000000000000000000000001/gift-cards', statuses: [405] },
  {
    path: '/api/gift-cards/orders/000000000000000000000001',
    statuses: [404],
    contains: ['GIFT_CARD_ORDER_NOT_FOUND'],
  },
  {
    path: '/api/public/invoices/smoke-test-token',
    statuses: [404],
    contains: ['INVOICE_SHARE_NOT_FOUND'],
  },
  {
    path: '/api/support/tickets/000000000000000000000001',
    statuses: [404],
    contains: ['SUPPORT_TICKET_NOT_FOUND'],
  },
  { path: '/api/tours/not-a-tour/availability', statuses: [400] },
  {
    path: '/api/admin/bookings/000000000000000000000001/confirm',
    statuses: [404],
  },
  { path: '/api/csp-report', statuses: [405] },
  { path: '/does-not-exist', statuses: [404], contains: ['404'] },
  { path: '/test', statuses: [404] },
  { path: '/accommodation', statuses: [404] },
  { path: '/admin/bookings', statuses: [404] },
];

const REQUIRED_HEADERS = [
  'content-security-policy',
  'x-content-type-options',
  'referrer-policy',
  'cross-origin-opener-policy',
  'cross-origin-resource-policy',
];

function log(message) {
  process.stdout.write(`${message}\n`);
}

// npm hoists dependencies to the workspace root, so the app's own
// node_modules/.bin may not exist. Prefer the local install when present,
// otherwise fall back to the monorepo root.
function resolveNextBin() {
  const candidates = [
    path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next'),
    path.join(process.cwd(), '..', '..', 'node_modules', 'next', 'dist', 'bin', 'next'),
  ];

  return candidates.find((candidate) => existsSync(candidate)) || null;
}

async function waitForServer() {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE_URL}/`, { redirect: 'follow' });
      if (response.status > 0) return true;
    } catch (error) {
      // Not listening yet.
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  return false;
}

function stopServer(server) {
  return new Promise((resolve) => {
    if (server.exitCode !== null) {
      resolve();
      return;
    }

    const forceKill = setTimeout(() => {
      server.kill('SIGKILL');
      resolve();
    }, 3000);

    server.once('exit', () => {
      clearTimeout(forceKill);
      resolve();
    });

    server.kill('SIGTERM');
  });
}


async function checkInternalLinks(failures) {
  const seen = new Set();
  const checked = new Set();
  const queue = [];

  const addPath = (value) => {
    if (!value) return;
    const clean = value.split('#')[0];
    if (!clean.startsWith('/') || clean.startsWith('/_next') || clean.startsWith('/api')) return;
    if (/\.(png|jpe?g|svg|ico|webp|xml|txt|json|mp4|pdf)$/i.test(clean)) return;
    if (!seen.has(clean)) {
      seen.add(clean);
      queue.push(clean);
    }
  };

  try {
    const sitemap = await (await fetch(`${BASE_URL}/sitemap.xml`)).text();
    for (const match of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      addPath(new URL(match[1]).pathname);
    }
  } catch (error) {
    failures.push(`link check: could not read sitemap (${error.message})`);
    return;
  }

  const links = new Set();
  while (queue.length > 0 && seen.size < 120) {
    const pagePath = queue.shift();

    let html;
    try {
      const response = await fetch(`${BASE_URL}${pagePath}`, { redirect: 'follow' });
      if (!response.ok) {
        failures.push(`link check: ${pagePath} -> ${response.status}`);
        continue;
      }
      html = await response.text();
    } catch (error) {
      failures.push(`link check: ${pagePath} -> request failed (${error.message})`);
      continue;
    }

    for (const match of html.matchAll(/<a[^>]+href="([^"]+)"/g)) {
      const href = match[1];
      if (href === '#') {
        failures.push(`dead link "#" on ${pagePath}`);
        continue;
      }
      addPath(href);
      const clean = href.split('#')[0];
      if (
        clean.startsWith('/') &&
        !clean.startsWith('/_next') &&
        !clean.startsWith('/api') &&
        !/\.(png|jpe?g|svg|ico|webp|xml|txt|json|mp4|pdf)$/i.test(clean)
      ) {
        links.add(clean);
      }
    }
  }

  for (const link of links) {
    if (checked.has(link)) continue;
    checked.add(link);
    try {
      const response = await fetch(`${BASE_URL}${link}`, { redirect: 'follow' });
      if (!response.ok) {
        failures.push(`broken internal link: ${link} -> ${response.status}`);
      }
    } catch (error) {
      failures.push(`broken internal link: ${link} -> request failed`);
    }
  }

  log(`✔ Link check: ${seen.size} pages, ${checked.size} internal links`);
}

async function main() {
  if (!existsSync(path.join(process.cwd(), '.next', 'BUILD_ID'))) {
    log('✖ No production build found. Run `npm run build` before `npm run test:smoke`.');
    process.exitCode = 1;
    return;
  }

  const nextBin = resolveNextBin();

  if (!nextBin) {
    log('✖ Could not locate the Next.js binary. Run `npm install` at the repository root.');
    process.exitCode = 1;
    return;
  }

  const server = spawn(process.execPath, [nextBin, 'start', '-p', PORT], {
    cwd: process.cwd(),
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let serverOutput = '';
  server.stdout.on('data', (chunk) => {
    serverOutput += chunk.toString();
  });
  server.stderr.on('data', (chunk) => {
    serverOutput += chunk.toString();
  });

  const failures = [];

  try {
    const ready = await waitForServer();

    if (!ready) {
      failures.push(`server did not start within ${STARTUP_TIMEOUT_MS / 1000}s`);
    } else {
      for (const route of ROUTES) {
        try {
          const response = await fetch(`${BASE_URL}${route.path}`, { redirect: 'follow' });
          const ok = route.statuses.includes(response.status);

          if (!ok) {
            failures.push(`${route.path} -> ${response.status} (expected ${route.statuses.join('/')})`);
          }

          const text = await response.text();

          if (route.json) {
            let body = null;
            try {
              body = JSON.parse(text);
            } catch (error) {
              body = null;
            }
            if (!body || typeof body.status !== 'string') {
              failures.push(`${route.path} -> response was not health JSON`);
            }
          }

          for (const needle of route.contains || []) {
            if (!text.includes(needle)) {
              failures.push(`${route.path} -> missing expected content "${needle}"`);
            }
          }

          if (route.path === '/') {
            for (const header of REQUIRED_HEADERS) {
              if (!response.headers.get(header)) {
                failures.push(`missing security header: ${header}`);
              }
            }
          }

          log(`${ok ? '✔' : '✖'} ${route.path} -> ${response.status}`);
        } catch (error) {
          failures.push(`${route.path} -> request failed: ${error.message}`);
          log(`✖ ${route.path} -> request failed`);
        }
      }

      await checkInternalLinks(failures);
    }
  } finally {
    await stopServer(server);
  }

  if (failures.length > 0) {
    log('\nSmoke test failed:');
    for (const failure of failures) log(`  • ${failure}`);
    if (serverOutput) log(`\nServer output:\n${serverOutput.slice(-4000)}`);
    process.exitCode = 1;
    return;
  }

  log(`\nSmoke test passed (${ROUTES.length} routes).`);
}

main().catch((error) => {
  log(`✖ Smoke test crashed: ${error.stack || error.message}`);
  process.exitCode = 1;
});
