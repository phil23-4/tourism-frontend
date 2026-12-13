import test from 'node:test';
import assert from 'node:assert/strict';

import { searchContent } from '../../lib/search.js';

const catalogue = {
  attractions: [
    {
      id: 'a1',
      attractionName: 'Victoria Falls',
      slug: 'victoria-falls',
      category: 'Waterfall',
      summary: 'The Smoke That Thunders',
      destination: { name: 'Victoria Falls' },
      mainImage: { url: 'https://example.com/a1.jpg' },
    },
    {
      id: 'a2',
      attractionName: 'Hwange Main Camp',
      slug: 'hwange-main-camp',
      category: 'Wildlife Area',
      summary: 'Big game country',
      mainImage: null,
    },
  ],
  tours: [
    {
      id: 't1',
      name: 'Victoria Falls Rainforest Walk',
      slug: 'victoria-falls-rainforest-walk',
      category: 'Walking Tour',
      summary: 'A guided walk through the rainforest',
      mainImage: { url: 'https://example.com/t1.jpg' },
    },
  ],
  destinations: [
    {
      id: 'd1',
      name: 'Victoria Falls',
      summary: 'Zimbabwe’s iconic waterfall town',
      keywords: ['falls', 'waterfall'],
      cover: { url: 'https://example.com/d1.jpg' },
    },
  ],
};

test('searchContent returns grouped matches for each content type', () => {
  const results = searchContent(catalogue, 'victoria');

  assert.equal(results.attractions.length, 1);
  assert.equal(results.attractions[0].url, '/attractions/victoria-falls');
  assert.equal(results.tours.length, 1);
  assert.equal(results.tours[0].url, '/tours/victoria-falls-rainforest-walk');
  assert.equal(results.destinations.length, 1);
  assert.equal(results.destinations[0].url, '/attractions?region=d1');
});

test('searchContent matches categories and destination names', () => {
  assert.equal(searchContent(catalogue, 'wildlife').attractions[0].id, 'a2');
  assert.equal(searchContent(catalogue, 'thunders').attractions[0].id, 'a1');
});

test('searchContent ignores short or empty queries', () => {
  assert.deepEqual(searchContent(catalogue, ''), {
    attractions: [],
    tours: [],
    destinations: [],
  });
  assert.deepEqual(searchContent(catalogue, 'v'), {
    attractions: [],
    tours: [],
    destinations: [],
  });
});

test('searchContent does not mutate the catalogue', () => {
  const before = JSON.stringify(catalogue);
  searchContent(catalogue, 'falls');
  assert.equal(JSON.stringify(catalogue), before);
});
