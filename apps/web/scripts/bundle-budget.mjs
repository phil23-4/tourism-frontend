#!/usr/bin/env node
// Initial-JS budget for every page, computed from the Next build manifest.
//
// Next prints bundle sizes, but nothing fails the build when a page quietly
// grows. This sums the gzipped bytes of the JS files a page loads up front and
// fails CI above BUNDLE_BUDGET_KB (default 230 KB).

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = Number(process.env.BUNDLE_BUDGET_KB || 230);
const BUILD_DIR = path.join(process.cwd(), '.next');
const MANIFEST = path.join(BUILD_DIR, 'build-manifest.json');

function main() {
  if (!existsSync(MANIFEST)) {
    process.stdout.write('✖ No build manifest found. Run `npm run build` first.\n');
    process.exitCode = 1;
    return;
  }

  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  const pages = manifest.pages || {};
  const sizes = new Map();

  function gzipKb(file) {
    if (sizes.has(file)) return sizes.get(file);

    const full = path.join(BUILD_DIR, file);
    const bytes = gzipSync(readFileSync(full)).length / 1024;
    sizes.set(file, bytes);
    return bytes;
  }

  const rows = Object.entries(pages)
    .map(([route, files]) => {
      const initial = [...new Set(files)].filter((file) => file.endsWith('.js'));
      const kb = initial.reduce((total, file) => total + gzipKb(file), 0);
      return { route, kb, chunks: initial.length };
    })
    .sort((a, b) => b.kb - a.kb);

  if (rows.length === 0) {
    process.stdout.write('✖ Build manifest has no pages.\n');
    process.exitCode = 1;
    return;
  }

  process.stdout.write(`Initial JS budget: ${BUDGET_KB} KB gzipped per page\n`);
  for (const row of rows.slice(0, 10)) {
    process.stdout.write(
      `  ${row.kb > BUDGET_KB ? '✖' : '•'} ${row.route.padEnd(28)} ${row.kb.toFixed(1)} KB (${row.chunks} files)\n`
    );
  }

  const over = rows.filter((row) => row.kb > BUDGET_KB);

  if (over.length > 0) {
    process.stdout.write(`\n✖ ${over.length} page(s) exceed the budget:\n`);
    for (const row of over) {
      process.stdout.write(`  ${row.route} -> ${row.kb.toFixed(1)} KB\n`);
    }
    process.stdout.write(
      '\nReduce the bundle or, if the growth is intentional, raise BUNDLE_BUDGET_KB in CI.\n'
    );
    process.exitCode = 1;
    return;
  }

  process.stdout.write(
    `\n✔ All ${rows.length} pages are within the ${BUDGET_KB} KB budget (largest: ${rows[0].route} at ${rows[0].kb.toFixed(1)} KB).\n`
  );
}

main();
