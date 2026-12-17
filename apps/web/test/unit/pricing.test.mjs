import test from 'node:test';
import assert from 'node:assert/strict';

import { getTourPricing } from '../../lib/pricing.js';

test('getTourPricing uses price when there is no discount', () => {
  assert.deepEqual(getTourPricing({ price: 45 }), {
    current: 45,
    original: null,
    saving: 0,
    hasDiscount: false,
  });
});

test('getTourPricing treats priceDiscount as the discounted price', () => {
  assert.deepEqual(getTourPricing({ price: 45, priceDiscount: 40 }), {
    current: 40,
    original: 45,
    saving: 5,
    hasDiscount: true,
  });
});

test('getTourPricing ignores a discount equal to or above the price', () => {
  assert.equal(getTourPricing({ price: 45, priceDiscount: 45 }).hasDiscount, false);
  assert.equal(getTourPricing({ price: 45, priceDiscount: 50 }).hasDiscount, false);
});

test('getTourPricing handles missing or invalid prices', () => {
  assert.equal(getTourPricing({}).current, null);
  assert.equal(getTourPricing({ price: 'nope' }).current, null);
  assert.equal(getTourPricing({ price: 45, priceDiscount: '0' }).hasDiscount, false);
});
