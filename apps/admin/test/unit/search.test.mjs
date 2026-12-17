import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SEARCH_GROUPS,
  SEARCH_MIN_QUERY_LENGTH,
  searchMatchScore,
  searchMatchesTerms,
  searchResultHref,
  tokenizeSearchQuery,
  truncateSearchText,
  validateSearchQuery,
} from '../../lib/search.js';

test('search query validation enforces length bounds', () => {
  const invalidShort = validateSearchQuery({ q: ' a ' });
  assert.equal(invalidShort.valid, false);
  assert.match(invalidShort.errors.q, /at least 2/);

  const valid = validateSearchQuery({ q: '  victoria falls  ' });
  assert.equal(valid.valid, true);
  assert.equal(valid.value.q, 'victoria falls');

  assert.equal(
    validateSearchQuery({ q: 'x'.repeat(101) }).valid,
    false
  );
  assert.ok(SEARCH_MIN_QUERY_LENGTH === 2);
  assert.ok(SEARCH_GROUPS.some((group) => group.type === 'payment'));
});

test('search terms match all tokens across nested values', () => {
  const terms = tokenizeSearchQuery('  Victoria   safari ');
  assert.deepEqual(terms, ['victoria', 'safari']);
  assert.equal(
    searchMatchesTerms(terms, [
      'Victoria Falls Safari',
      { nested: { note: 'best trip' } },
    ]),
    true
  );
  assert.equal(
    searchMatchesTerms(terms, ['Victoria Falls', 'city tour']),
    false
  );
  assert.equal(searchMatchesTerms([], ['anything']), false);
});

test('search match scoring ranks title matches above field matches', () => {
  const exact = searchMatchScore(
    'harare',
    'Harare',
    ['Capital of Zimbabwe']
  );
  const fieldOnly = searchMatchScore(
    'harare',
    'Zimbabwe',
    ['Visited Harare last year']
  );

  assert.ok(exact > fieldOnly);
  assert.equal(
    searchMatchScore('harare', 'Harare', ['Capital city']),
    exact
  );
  assert.equal(searchMatchScore('missing', 'Harare', ['Capital city']), 0);
});

test('search presentation helpers truncate and map routes', () => {
  assert.equal(
    truncateSearchText('a very long destination summary', 12),
    'a very long…'
  );
  assert.equal(truncateSearchText('short', 20), 'short');
  assert.equal(searchResultHref('booking', 'b1'), '/bookings/b1');
  assert.equal(
    searchResultHref('payout_account', 'p1'),
    null
  );
  assert.equal(searchResultHref('destination', 'd 1'), '/content/destinations/d%201');
});
