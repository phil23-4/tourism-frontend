#!/usr/bin/env node
// Check the deployment environment before shipping.
//
//   npm run check:env            # report only (exit 0)
//   npm run check:env -- --ci    # require build-critical public vars (CI)
//   npm run check:env -- --strict  # require everything needed for launch
//
// Run against the production environment, e.g. after `vercel env pull`.

import process from 'node:process';

import { validateEnv } from '../lib/env-check.js';

const args = new Set(process.argv.slice(2));
const mode = args.has('--strict') ? 'strict' : args.has('--ci') ? 'ci' : 'default';

const { results, errors, warnings, ok } = validateEnv(process.env, { mode });
const label = { error: '✖', warn: '•', ok: '✓' };

process.stdout.write(`Environment check (${mode || 'report'} mode)\n\n`);

let currentGroup = null;
for (const result of results) {
  if (result.group !== currentGroup) {
    currentGroup = result.group;
    process.stdout.write(`\n${currentGroup}\n`);
  }
  process.stdout.write(`  ${label[result.status]} ${result.name.padEnd(34)} ${result.message}\n`);
}

process.stdout.write(
  `\n${ok ? '✓' : '✖'} ${errors.length} error(s), ${warnings.length} warning(s)\n`
);

if (mode === 'strict' && !ok) {
  process.stdout.write(
    '\nFill the missing values in Vercel → Settings → Environment Variables (see DEPLOYMENT.md), then redeploy.\n'
  );
}

process.exitCode = ok ? 0 : 1;
