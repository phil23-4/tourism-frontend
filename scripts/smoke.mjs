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
  { path: '/signup', statuses: [200] },
  { path: '/contact', statuses: [200] },
  { path: '/terms', statuses: [200] },
  { path: '/privacy', statuses: [200] },
  { path: '/cookies', statuses: [200] },
  { path: '/meet-in-zim', statuses: [200] },
  { path: '/robots.txt', statuses: [200], contains: ['Sitemap:', 'Disallow: /api/'] },
  { path: '/sitemap.xml', statuses: [200], contains: ['<urlset', '/attractions/'] },
  { path: '/api/health', statuses: [200, 503], json: true },
  { path: '/api/session', statuses: [200] },
  { path: '/api/session/login', statuses: [405] },
  { path: '/api/csp-report', statuses: [405] },
  { path: '/does-not-exist', statuses: [404], contains: ['404'] },
  { path: '/test', statuses: [404] },
  { path: '/accommodation', statuses: [404] },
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

async function main() {
  if (!existsSync(path.join(process.cwd(), '.next', 'BUILD_ID'))) {
    log('✖ No production build found. Run `npm run build` before `npm run test:smoke`.');
    process.exitCode = 1;
    return;
  }

  const nextBin = path.join(process.cwd(), 'node_modules', '.bin', 'next');
  const server = spawn(nextBin, ['start', '-p', PORT], {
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
