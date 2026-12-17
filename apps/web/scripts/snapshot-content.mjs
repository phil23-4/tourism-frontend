#!/usr/bin/env node
// Refresh content/snapshot.json from the tourism API.
//
// The snapshot is the build-time fallback for lib/data.js: if the API is down
// (or returns an empty catalogue) during `next build`, the site is still built
// from the last known-good content instead of silently shipping empty pages.
//
// Run with `npm run content:snapshot` and commit the result.

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { API_BASE, fetchJson } from '@visit-zimbabwe/shared/api';

async function fetchAll(path, resourceKey, pageSize = 100) {
  const results = [];
  let page = 1;
  let totalPages = 1;

  do {
    const data = await fetchJson(`${path}?page=${page}&limit=${pageSize}`);
    const pageData = data?.[resourceKey];

    if (!pageData) {
      throw new Error(`Unexpected response shape for ${path}: missing "${resourceKey}"`);
    }

    results.push(...(pageData.results || []));
    totalPages = pageData.totalPages || 1;
    page += 1;
  } while (page <= totalPages);

  return results;
}

async function main() {
  process.stdout.write(`Snapshotting content from ${API_BASE}\n`);

  const [destinations, categories, attractions, tours] = await Promise.all([
    fetchJson('/v1/destinations?limit=100').then((data) => data.destinations?.results || []),
    fetchJson('/v1/attractions/categories').then((data) => data.categories || []),
    fetchAll('/v1/attractions', 'attractions'),
    fetchAll('/v1/tours', 'tour'),
  ]);

  if (attractions.length === 0 || tours.length === 0) {
    throw new Error('Refusing to write an empty snapshot (attractions or tours came back empty)');
  }

  const snapshot = {
    generatedAt: new Date().toISOString(),
    source: API_BASE,
    destinations,
    categories,
    attractions,
    tours,
  };

  const output = path.join(process.cwd(), 'content', 'snapshot.json');
  mkdirSync(path.dirname(output), { recursive: true });
  writeFileSync(output, `${JSON.stringify(snapshot, null, 2)}\n`);

  process.stdout.write(
    `Wrote ${output}\n` +
      `  destinations: ${destinations.length}\n` +
      `  categories:   ${categories.length}\n` +
      `  attractions:  ${attractions.length}\n` +
      `  tours:        ${tours.length}\n`
  );
}

main().catch((error) => {
  process.stderr.write(`Snapshot failed: ${error.stack || error.message}\n`);
  process.exitCode = 1;
});
