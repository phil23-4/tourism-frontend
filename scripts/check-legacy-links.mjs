#!/usr/bin/env node
// Guards against the Next 13+ `<Link><a>` pattern, which renders invalid
// nested anchors, breaks React hydration and throws in `next dev`.
//
// Run in CI before the build: `npm run check:legacy-links`.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOTS = ['pages', 'components'];
const files = [];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(js|jsx|ts|tsx)$/.test(entry)) files.push(full);
  }
}

for (const root of ROOTS) walk(root);

const offenders = [];
for (const file of files) {
  const source = readFileSync(file, 'utf8');
  const match = source.match(/<Link\b[^>]*>\s*<a\b/);
  if (match) {
    const line = source.slice(0, match.index).split('\n').length;
    offenders.push(`${file}:${line}`);
  }
}

if (offenders.length > 0) {
  console.error('✖ Legacy <Link><a> markup found (invalid nested anchors):');
  for (const offender of offenders) console.error(`  • ${offender}`);
  console.error('\nUse <Link href="…" className="…">children</Link> instead.');
  process.exitCode = 1;
} else {
  console.log(`✔ No legacy <Link><a> markup in ${files.length} source files.`);
}
