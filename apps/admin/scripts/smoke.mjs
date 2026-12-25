#!/usr/bin/env node
// Dependency-free HTTP smoke test for the admin deployable.
//
// Boots the production build, checks the unauthenticated routes, the security
// headers and the noindex posture, then shuts the server down.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const PORT = process.env.ADMIN_SMOKE_PORT || '3312';
const BASE_URL = `http://127.0.0.1:${PORT}`;
const STARTUP_TIMEOUT_MS = 60_000;

const ROUTES = [
  { path: '/signin', statuses: [200], contains: ['Sign in', 'Visit Zimbabwe Admin'] },
  { path: '/mfa-setup', statuses: [200], contains: ['Sign in'] },
  { path: '/roles', statuses: [200], contains: ['Sign in'] },
  { path: '/', statuses: [200], contains: ['Sign in'] },
  { path: '/settings', statuses: [200], contains: ['Sign in'] },
  { path: '/bookings', statuses: [200], contains: ['Sign in'] },
  { path: '/reviews', statuses: [200], contains: ['Sign in'] },
  { path: '/reviews/reports', statuses: [200], contains: ['Sign in'] },
  { path: '/support', statuses: [200], contains: ['Sign in'] },
  { path: '/reports', statuses: [200], contains: ['Sign in'] },
  { path: '/communications/notifications', statuses: [200], contains: ['Sign in'] },
  { path: '/communications/notifications/000000000000000000000001', statuses: [200], contains: ['Sign in'] },
  { path: '/communications/templates', statuses: [200], contains: ['Sign in'] },
  { path: '/communications/templates/000000000000000000000001', statuses: [200], contains: ['Sign in'] },
  { path: '/communications/announcements', statuses: [200], contains: ['Sign in'] },
  { path: '/communications/announcements/000000000000000000000001', statuses: [200], contains: ['Sign in'] },
  { path: '/support/000000000000000000000001', statuses: [200], contains: ['Sign in'] },
  { path: '/people', statuses: [200], contains: ['Sign in'] },
  { path: '/people/new', statuses: [200], contains: ['Sign in'] },
  { path: '/content/destinations', statuses: [200], contains: ['Sign in'] },
  { path: '/content/attractions', statuses: [200], contains: ['Sign in'] },
  { path: '/content/tours', statuses: [200], contains: ['Sign in'] },
  { path: '/media', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/payments', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/payouts', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/payouts/new', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/payout-accounts', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/ledger', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/promo-codes', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/gift-cards', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/gift-cards/000000000000000000000001', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/gift-card-exceptions', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/deposit-schedules', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/invoices', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/reconciliation', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/accounting-exports', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/invoices/000000000000000000000001', statuses: [200], contains: ['Sign in'] },
  { path: '/finance/deposit-schedules/000000000000000000000001', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/approvals', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/approvals/000000000000000000000001', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/deletion-batches', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/deletion-batches/000000000000000000000001', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/bulk-operations', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/bulk-operations/new', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/bulk-operations/000000000000000000000001', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/exports', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/exports/000000000000000000000001', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/jobs', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/jobs/notifications%3Asend', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/webhooks', statuses: [200], contains: ['Sign in'] },
  { path: '/operations/webhooks/000000000000000000000001', statuses: [200], contains: ['Sign in'] },
  { path: '/recovery/restore-requests', statuses: [200], contains: ['Sign in'] },
  { path: '/recovery/deleted', statuses: [200], contains: ['Sign in'] },
  { path: '/recovery/audit', statuses: [200], contains: ['Sign in'] },
  { path: '/api/session', statuses: [200], json: true },
  { path: '/api/session/login', statuses: [405] },
  { path: '/api/session/logout', statuses: [405] },
  { path: '/api/session/refresh', statuses: [405] },
  { path: '/api/session/mfa/verify', statuses: [405] },
  { path: '/api/session/mfa/status', statuses: [401] },
  { path: '/api/session/mfa/disable', statuses: [405] },
  { path: '/api/session/mfa/recovery-codes', statuses: [405] },
  { path: '/api/admin/roles', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/roles/permissions', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/roles/support', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/security/policy', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/me', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/bookings', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/reviews', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/reviews/reports', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/users', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/users/guide-options', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/destinations', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/attractions', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/tours', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/payments', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/ledger', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/promo-codes', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/promo-codes/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/promo-codes/000000000000000000000001/deactivate', statuses: [405] },
  { path: '/api/admin/gift-cards', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/gift-cards/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/gift-cards/000000000000000000000001/void', statuses: [405] },
  { path: '/api/admin/gift-card-exceptions', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/gift-card-exceptions/000000000000000000000001/resolve', statuses: [405] },
  { path: '/api/admin/deposit-schedules', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/deposit-schedules/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/invoices', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/invoices/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/invoices/000000000000000000000001/void', statuses: [405] },
  { path: '/api/admin/invoices/000000000000000000000001/credit-notes', statuses: [405] },
  { path: '/api/admin/reconciliation/reports', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/reconciliation/runs', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/reconciliation/exceptions', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/reconciliation/imports', statuses: [405] },
  { path: '/api/admin/reconciliation/imports/csv', statuses: [405] },
  { path: '/api/admin/reconciliation/exceptions/000000000000000000000001/resolve', statuses: [405] },
  { path: '/api/admin/accounting/exporters', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/accounting/integrity', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/accounting/exports', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/accounting/exports/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/accounting/exports/000000000000000000000001/download', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/users/000000000000000000000001/email-change', statuses: [405] },
  { path: '/api/admin/notification-outbox', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/notification-outbox/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/notification-outbox/000000000000000000000001/retry', statuses: [405] },
  { path: '/api/admin/notification-templates', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/notification-templates/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/notification-templates/000000000000000000000001/publish', statuses: [405] },
  { path: '/api/admin/notification-templates/000000000000000000000001/archive', statuses: [405] },
  { path: '/api/admin/notification-templates/000000000000000000000001/preview', statuses: [405] },
  { path: '/api/admin/notification-templates/000000000000000000000001/resend', statuses: [405] },
  { path: '/api/admin/announcements', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/announcements/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/announcements/000000000000000000000001/preview', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/announcements/000000000000000000000001/send', statuses: [405] },
  { path: '/api/admin/announcements/000000000000000000000001/cancel', statuses: [405] },
  { path: '/api/admin/payouts', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/payout-accounts', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/approvals', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/approvals/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/approvals/000000000000000000000001/approve', statuses: [405] },
  { path: '/api/admin/approvals/000000000000000000000001/reject', statuses: [405] },
  { path: '/api/admin/deletion-batches', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/deletion-batches/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/deletion-batches/000000000000000000000001/restore', statuses: [405] },
  { path: '/api/admin/deletion-batches/000000000000000000000001/purge', statuses: [405] },
  { path: '/api/admin/bulk-operations', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/bulk-operations/actions', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/bulk-operations/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/bulk-operations/000000000000000000000001/retry', statuses: [405] },
  { path: '/api/admin/bulk-operations/000000000000000000000001/cancel', statuses: [405] },
  { path: '/api/admin/exports', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/exports/exporters', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/exports/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/exports/000000000000000000000001/download', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/jobs', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/jobs/notifications%3Asend', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/webhooks', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/webhooks/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/webhooks/000000000000000000000001/replay', statuses: [405] },
  { path: '/api/admin/restore-requests', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/restore-requests/deleted', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/audit-events', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/summary', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/notifications', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/notification-preferences', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/search', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/support-tickets', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/support-tickets/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/support-tickets/assignees', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/support-tickets/000000000000000000000001/reply', statuses: [405] },
  { path: '/api/admin/overview', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/reports', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/reports/analytics.revenue/run', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/report-views', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/report-views/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/report-views/000000000000000000000001/run', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/media', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/media/000000000000000000000001', statuses: [401], contains: ['Please sign in again.'] },
  { path: '/api/admin/media/cleanup', statuses: [405] },
  { path: '/robots.txt', statuses: [200], contains: ['Disallow: /'] },
  { path: '/does-not-exist', statuses: [404] },
];

const REQUIRED_HEADERS = [
  'content-security-policy',
  'x-content-type-options',
  'x-frame-options',
  'referrer-policy',
  'x-robots-tag',
];

function log(message) {
  process.stdout.write(`${message}\n`);
}

function resolveNextBin() {
  const candidates = [
    path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next'),
    path.join(process.cwd(), '..', '..', 'node_modules', 'next', 'dist', 'bin', 'next'),
  ];

  return candidates.find((candidate) => existsSync(candidate)) || null;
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

async function waitForServer() {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE_URL}/signin`, { redirect: 'follow' });
      if (response.status > 0) return true;
    } catch (error) {
      // Not listening yet.
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  return false;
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
    if (!(await waitForServer())) {
      failures.push(`server did not start within ${STARTUP_TIMEOUT_MS / 1000}s`);
    } else {
      for (const route of ROUTES) {
        try {
          const response = await fetch(`${BASE_URL}${route.path}`, { redirect: 'follow' });
          const ok = route.statuses.includes(response.status);

          if (!ok) {
            failures.push(
              `${route.path} -> ${response.status} (expected ${route.statuses.join('/')})`
            );
          }

          const text = await response.text();

          if (route.json) {
            let body = null;
            try {
              body = JSON.parse(text);
            } catch (error) {
              body = null;
            }

            if (!body || body.authenticated !== false) {
              failures.push(`${route.path} -> expected an unauthenticated session JSON`);
            }
          }

          for (const needle of route.contains || []) {
            if (!text.includes(needle)) {
              failures.push(`${route.path} -> missing expected content "${needle}"`);
            }
          }

          if (route.path === '/signin') {
            for (const header of REQUIRED_HEADERS) {
              if (!response.headers.get(header)) {
                failures.push(`missing security header: ${header}`);
              }
            }

            const csp = response.headers.get('content-security-policy') || '';
            if (csp.includes('channel.io') || csp.includes('mapbox')) {
              failures.push('admin CSP allows public-site third-party origins');
            }

            if (!(response.headers.get('x-robots-tag') || '').includes('noindex')) {
              failures.push('admin responses are not marked noindex');
            }
          }

          log(`${ok ? '✔' : '✖'} ${route.path} -> ${response.status}`);
        } catch (error) {
          failures.push(`${route.path} -> request failed: ${error.message}`);
          log(`✖ ${route.path} -> request failed`);
        }
      }

      const rootResponse = await fetch(`${BASE_URL}/`, { redirect: 'manual' });
      const location = rootResponse.headers.get('location') || '';
      if (
        ![302, 303, 307, 308].includes(rootResponse.status) ||
        !location.endsWith('/signin')
      ) {
        failures.push(
          `unauthenticated / -> ${rootResponse.status} redirect ${location || '(none)'} (expected /signin)`
        );
      } else {
        log('✔ unauthenticated / redirects to /signin');
      }
    }
  } finally {
    await stopServer(server);
  }

  if (failures.length > 0) {
    log('\nAdmin smoke test failed:');
    for (const failure of failures) log(`  • ${failure}`);
    if (serverOutput) log(`\nServer output:\n${serverOutput.slice(-4000)}`);
    process.exitCode = 1;
    return;
  }

  log(`\nAdmin smoke test passed (${ROUTES.length} routes).`);
}

main().catch((error) => {
  log(`✖ Admin smoke test crashed: ${error.stack || error.message}`);
  process.exitCode = 1;
});
