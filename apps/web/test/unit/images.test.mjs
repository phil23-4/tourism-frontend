import test from 'node:test';
import assert from 'node:assert/strict';

import { collectImageUrls } from '../../lib/images.js';

test('collectImageUrls merges, filters and de-duplicates image entries', () => {
  const urls = collectImageUrls(
    { url: 'https://cdn.example/a.jpg' },
    [
      null,
      undefined,
      {},
      { url: '' },
      { url: 'https://cdn.example/a.jpg' },
      { url: 'https://cdn.example/b.jpg' },
      { url: '  https://cdn.example/c.jpg  ' },
      'https://cdn.example/d.jpg',
      '   ',
      42,
    ]
  );

  assert.deepEqual(urls, [
    'https://cdn.example/a.jpg',
    'https://cdn.example/b.jpg',
    'https://cdn.example/c.jpg',
    'https://cdn.example/d.jpg',
  ]);
});

test('collectImageUrls tolerates missing or non-array sources', () => {
  assert.deepEqual(collectImageUrls(), []);
  assert.deepEqual(
    collectImageUrls(undefined, null, {}, { notAUrl: true }),
    []
  );
});
