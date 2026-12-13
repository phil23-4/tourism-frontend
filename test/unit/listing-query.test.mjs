import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseListingQuery,
  toListingQuery,
} from '../../lib/listing-query.js';

const ATTRACTION_KEYS = ['category', 'region', 'rating', 'distance'];

test('parseListingQuery restores attraction filters', () => {
  const parsed = parseListingQuery(
    {
      q: 'falls',
      sort: '-ratingsAverage',
      page: '2',
      category: 'Waterfall,Gallery',
      region: 'destination-1,destination-2',
      rating: '4',
      distance: '25',
    },
    ATTRACTION_KEYS
  );

  assert.equal(parsed.searchQuery, 'falls');
  assert.equal(parsed.sort, '-ratingsAverage');
  assert.equal(parsed.page, 2);
  assert.deepEqual(parsed.filters.category, { Waterfall: true, Gallery: true });
  assert.deepEqual(parsed.filters.location, {
    'destination-1': true,
    'destination-2': true,
  });
  assert.deepEqual(parsed.filters.rating, { 4: true });
  assert.deepEqual(parsed.filters.distance, { 25: true });
});

test('toListingQuery emits canonical, shareable parameters', () => {
  const params = toListingQuery(
    {
      filters: {
        category: { Waterfall: true, Gallery: false },
        location: { 'destination-1': true },
        rating: { 4: true },
        distance: { 25: true },
      },
      searchQuery: 'falls',
      sort: '-ratingsAverage',
      page: 2,
    },
    ATTRACTION_KEYS
  );

  assert.equal(params.get('q'), 'falls');
  assert.equal(params.get('sort'), '-ratingsAverage');
  assert.equal(params.get('page'), '2');
  assert.equal(params.get('category'), 'Waterfall');
  assert.equal(params.get('region'), 'destination-1');
  assert.equal(params.get('rating'), '4');
  assert.equal(params.get('distance'), '25');
});

test('toListingQuery omits defaults', () => {
  const params = toListingQuery({ filters: {}, searchQuery: '', sort: '', page: 1 }, ATTRACTION_KEYS);
  assert.equal(params.toString(), '');
});

test('parse and serialise round-trip', () => {
  const original = {
    filters: { category: { Safari: true }, location: { hwange: true } },
    searchQuery: 'safari',
    sort: 'name:asc',
    page: 3,
  };
  const parsed = parseListingQuery(
    Object.fromEntries(toListingQuery(original, ATTRACTION_KEYS)),
    ATTRACTION_KEYS
  );
  assert.deepEqual(parsed.filters, original.filters);
  assert.equal(parsed.searchQuery, original.searchQuery);
  assert.equal(parsed.sort, original.sort);
  assert.equal(parsed.page, original.page);
});

test('invalid page values fall back to 1', () => {
  assert.equal(parseListingQuery({ page: 'nope' }, ATTRACTION_KEYS).page, 1);
  assert.equal(parseListingQuery({ page: '-2' }, ATTRACTION_KEYS).page, 1);
});
