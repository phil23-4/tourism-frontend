import test from 'node:test';
import assert from 'node:assert/strict';

import { haversineKm, isWithinDistance, toLatLng } from '../../lib/geo.js';

test('toLatLng converts GeoJSON [lng, lat] in the right order', () => {
  assert.deepEqual(toLatLng([25.852, -17.924]), { longitude: 25.852, latitude: -17.924 });
});

test('toLatLng rejects malformed coordinates', () => {
  assert.equal(toLatLng(null), null);
  assert.equal(toLatLng([]), null);
  assert.equal(toLatLng(['a', 'b']), null);
  assert.equal(toLatLng([25.852, 100]), null);
  assert.equal(toLatLng([200, -17.924]), null);
});

test('haversineKm measures a known distance', () => {
  const distance = haversineKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 });
  assert.ok(Math.abs(distance - 111.19) < 0.5, `expected ~111.19 km, got ${distance}`);
  assert.equal(haversineKm({ lat: -17.9, lng: 25.8 }, { lat: -17.9, lng: 25.8 }), 0);
});

test('isWithinDistance filters by radius', () => {
  const victoriaFalls = [25.852, -17.924];
  const nearby = { lat: -17.918, lng: 25.844 }; // a few hundred metres away

  assert.equal(isWithinDistance(victoriaFalls, nearby, 5), true);
  assert.equal(isWithinDistance(victoriaFalls, { lat: -20.15, lng: 28.58 }, 100), false); // Bulawayo
});

test('isWithinDistance is defensive about missing data', () => {
  assert.equal(isWithinDistance(null, { lat: 0, lng: 0 }, 10), false);
  assert.equal(isWithinDistance([25.852, -17.924], null, 10), false);
  assert.equal(isWithinDistance([25.852, -17.924], { lat: 0, lng: 0 }, undefined), false);
  assert.equal(isWithinDistance([25.852, -17.924], { lat: 0, lng: 0 }, 'ten'), false);
});
