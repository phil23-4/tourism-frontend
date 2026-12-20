#!/usr/bin/env node
// Dependency-free accessibility guard.
//
// Boots the production build and checks every key page for the issues that are
// cheap to catch without a browser: missing lang/title/description, multiple or
// missing h1, images without alt, unnamed links/buttons, href="#", and zoom
// blocking. It is not a replacement for a full axe/manual audit, but it fails
// CI on regressions.
//
// Run `npm run build` first (CI does).

import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { auditHtml } from '../lib/a11y.js';

const PORT = process.env.A11Y_PORT || '3321';
const BASE_URL = `http://127.0.0.1:${PORT}`;
const STARTUP_TIMEOUT_MS = 60_000;

const STATIC_ROUTES = [
  '/',
  '/attractions',
  '/tours',
  '/about',
  '/contact',
  '/support',
  '/gift-cards',
  '/gift-cards/balance',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/restore-account',
  '/terms',
  '/privacy',
  '/cookies',
  '/getting-here',
  '/plan',
  '/saved',
  '/visa-information',
  '/practical-information',
  '/weather',
  '/why-invest',
  '/special-economic-zones',
  '/meet-in-zim',
  '/does-not-exist',
];

function dynamicRoutes() {
  const file = path.join(process.cwd(), 'content', 'snapshot.json');

  if (!existsSync(file)) return [];

  const snapshot = JSON.parse(readFileSync(file, 'utf8'));
  const attractions = (snapshot.attractions || []).slice(0, 2).map((item) => `/attractions/${item.slug}`);
  const tours = (snapshot.tours || []).slice(0, 2).map((item) => `/tours/${item.slug}`);

  return [...attractions, ...tours];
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
      const response = await fetch(`${BASE_URL}/`);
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
    process.stdout.write('✖ No production build found. Run `npm run build` first.\n');
    process.exitCode = 1;
    return;
  }

  const nextBinCandidates = [
    path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next'),
    path.join(process.cwd(), '..', '..', 'node_modules', 'next', 'dist', 'bin', 'next'),
  ];
  const nextBin = nextBinCandidates.find((candidate) => existsSync(candidate));

  if (!nextBin) {
    process.stdout.write('✖ Could not locate the Next.js binary. Run `npm install` at the repository root.\n');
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
      const routes = [...STATIC_ROUTES, ...dynamicRoutes()];

      for (const route of routes) {
        try {
          const response = await fetch(`${BASE_URL}${route}`, { redirect: 'follow' });
          const html = await response.text();
          const issues = auditHtml(html);

          // A 404 page is still expected to be accessible; only flag real errors.
          if (response.status >= 500) issues.push(`HTTP ${response.status}`);

          if (issues.length > 0) {
            failures.push({ route, issues });
            process.stdout.write(`✖ ${route}\n`);
            for (const issue of issues) process.stdout.write(`    - ${issue}\n`);
          } else {
            process.stdout.write(`✔ ${route}\n`);
          }
        } catch (error) {
          failures.push({ route, issues: [`request failed: ${error.message}`] });
          process.stdout.write(`✖ ${route} (request failed)\n`);
        }
      }
    }
  } finally {
    await stopServer(server);
  }

  if (failures.length > 0) {
    process.stdout.write(`\nAccessibility check failed for ${failures.length} route(s).\n`);
    if (serverOutput) process.stdout.write(`\nServer output:\n${serverOutput.slice(-3000)}\n`);
    process.exitCode = 1;
    return;
  }

  process.stdout.write(`\nAccessibility check passed.\n`);
}

main().catch((error) => {
  process.stdout.write(`✖ Accessibility check crashed: ${error.stack || error.message}\n`);
  process.exitCode = 1;
});
