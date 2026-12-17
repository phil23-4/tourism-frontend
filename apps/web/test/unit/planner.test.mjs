import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  DEFAULT_DAYS,
  MAX_DAYS,
  buildPlanQuery,
  parsePlanQuery,
  planTrip,
} from '../../lib/planner.js';

const catalogue = {
  destinations: [
    {
      id: 'd1',
      name: 'Falls',
      slug: 'falls',
      keywords: ['waterfall', 'Zambezi', 'adventure'],
      summary: 'A waterfall town on the river.',
    },
    {
      id: 'd2',
      name: 'Wild Park',
      slug: 'wild-park',
      keywords: ['safari', 'wildlife', 'elephants'],
      summary: 'Big game country.',
    },
  ],
  attractions: [
    {
      id: 'a1',
      attractionName: 'Mighty Falls',
      slug: 'mighty-falls',
      category: 'Waterfall',
      summary: 'The smoke that thunders.',
      destination: { id: 'd1', name: 'Falls' },
      ratingsAverage: 4.8,
      mainImage: { url: 'https://example.com/a1.jpg' },
      isAccessibleForFree: false,
    },
    {
      id: 'a2',
      attractionName: 'Falls Bridge',
      slug: 'falls-bridge',
      category: 'Landmark',
      summary: 'A historic crossing.',
      destination: { id: 'd1', name: 'Falls' },
      ratingsAverage: 4.2,
      isAccessibleForFree: true,
    },
    {
      id: 'b1',
      attractionName: 'Wild Camp',
      slug: 'wild-camp',
      category: 'Wildlife Area',
      summary: 'Elephants come to the waterhole.',
      destination: { id: 'd2', name: 'Wild Park' },
      ratingsAverage: 4.6,
    },
    {
      id: 'b2',
      attractionName: 'Wild Pan',
      slug: 'wild-pan',
      category: 'Wildlife Viewing',
      summary: 'Rhino sightings at dawn.',
      destination: { id: 'd2', name: 'Wild Park' },
      ratingsAverage: 4.4,
    },
    {
      id: 'b3',
      attractionName: 'Wild View',
      slug: 'wild-view',
      category: 'Wildlife Viewing',
      summary: 'Game drives across open plains.',
      destination: { id: 'd2', name: 'Wild Park' },
      ratingsAverage: 4.3,
    },
  ],
  tours: [
    {
      id: 't1',
      name: 'Falls Rafting',
      slug: 'falls-rafting',
      category: 'Adventure',
      summary: 'A half day on the rapids.',
      description: 'Rafting adventure on the river.',
      attraction: 'a1',
      duration: 1,
      price: 100,
      ratingsAverage: 4.7,
    },
    {
      id: 't2',
      name: 'Wild Canoe Safari',
      slug: 'wild-canoe-safari',
      category: 'Canoe Safari',
      summary: 'Three days on the river.',
      description: 'A guided canoe safari.',
      attraction: 'b1',
      duration: 3,
      price: 250,
      ratingsAverage: 4.9,
    },
    {
      id: 't3',
      name: 'Wild Game Drive',
      slug: 'wild-game-drive',
      category: 'Safari',
      summary: 'A guided game drive.',
      description: 'Safari wildlife viewing.',
      attraction: 'b1',
      duration: 1,
      price: 80,
      ratingsAverage: 4.5,
    },
    {
      id: 't4',
      name: 'Falls Sunset Cruise',
      slug: 'falls-sunset-cruise',
      category: 'River Cruise',
      summary: 'A river cruise at sunset.',
      description: 'Cruise on the Zambezi.',
      attraction: 'a1',
      duration: 1,
      price: 60,
      ratingsAverage: 4.4,
    },
  ],
};

function allItems(result) {
  return result.days.flatMap((dayPlan) => dayPlan.items);
}

test('produces the same plan for the same input and only links catalogue entries', () => {
  const input = { days: 3, interests: ['wildlife'], pace: 'balanced' };
  const first = planTrip(input, catalogue);
  const second = planTrip(input, catalogue);

  assert.deepEqual(first, second);
  assert.ok(first.days.length > 0);

  const attractionSlugs = new Set(catalogue.attractions.map((item) => item.slug));
  const tourSlugs = new Set(catalogue.tours.map((item) => item.slug));

  for (const item of allItems(first)) {
    if (item.type === 'attraction') {
      assert.equal(item.url, `/attractions/${item.url.split('/').pop()}`);
      assert.ok(attractionSlugs.has(item.url.split('/').pop()));
    } else {
      assert.equal(item.url, `/tours/${item.url.split('/').pop()}`);
      assert.ok(tourSlugs.has(item.url.split('/').pop()));
    }
  }
});

test('a chosen destination limits the plan to that destination', () => {
  const result = planTrip(
    { days: 3, destination: 'wild-park', interests: ['wildlife'] },
    catalogue
  );

  assert.equal(result.input.destination.id, 'd2');
  assert.deepEqual(
    result.bases.map((base) => base.id),
    ['d2']
  );
  assert.ok(result.days.every((dayPlan) => dayPlan.destination.id === 'd2'));
});

test('interests steer destination ranking', () => {
  const water = planTrip({ days: 2, interests: ['water'], pace: 'relaxed' }, catalogue);
  const wildlife = planTrip(
    { days: 2, interests: ['wildlife'], pace: 'relaxed' },
    catalogue
  );

  assert.equal(water.bases[0].id, 'd1');
  assert.equal(wildlife.bases[0].id, 'd2');
});

test('pace caps the number of experiences per day', () => {
  const relaxed = planTrip(
    { days: 1, destination: 'wild-park', pace: 'relaxed' },
    catalogue
  );
  const active = planTrip(
    { days: 1, destination: 'wild-park', pace: 'active' },
    catalogue
  );

  assert.ok(relaxed.days[0].items.length <= 1);
  assert.ok(active.days[0].items.length <= 3);
  assert.ok(active.days[0].items.length >= relaxed.days[0].items.length);
});

test('multi-day tours span consecutive days and are never overlapped', () => {
  const result = planTrip(
    { days: 3, destination: 'wild-park', interests: ['wildlife'], pace: 'relaxed' },
    catalogue
  );

  assert.equal(result.days.length, 3);
  for (const [index, dayPlan] of result.days.entries()) {
    assert.equal(dayPlan.items.length, 1);
    assert.equal(dayPlan.items[0].title, 'Wild Canoe Safari');
    assert.equal(dayPlan.items[0].partIndex, index + 1);
    assert.equal(dayPlan.items[0].partCount, 3);
  }
  assert.equal(result.uniqueActivities, 1);
  assert.equal(result.estimatedTourCost, 250);
});

test('the budget caps guide prices for all scheduled tours', () => {
  const result = planTrip(
    {
      days: 2,
      destination: 'falls',
      interests: ['water'],
      pace: 'active',
      budget: 100,
    },
    catalogue
  );

  const tours = new Map(
    allItems(result)
      .filter((item) => item.type === 'tour')
      .map((item) => [item.id, item.price])
  );
  const tourTotal = [...tours.values()].reduce((total, price) => total + price, 0);

  assert.ok(tourTotal <= 100);
  assert.equal(result.estimatedTourCost, tourTotal);
  assert.ok(allItems(result).every((item) => item.type !== 'tour' || item.price <= 100));
});

test('days are clamped and long trips still fill the requested days', () => {
  const result = planTrip({ days: 500, interests: ['wildlife'] }, catalogue);

  assert.equal(result.input.days, MAX_DAYS);
  assert.equal(result.days.length, MAX_DAYS);
});

test('an empty catalogue returns an honest empty plan', () => {
  const result = planTrip({ days: 3 }, {});

  assert.deepEqual(result.days, []);
  assert.equal(result.uniqueActivities, 0);
  assert.match(result.notes.join(' '), /No experiences/i);
});

test('query helpers round-trip a shareable plan', () => {
  const parsed = parsePlanQuery({
    days: '7',
    destination: 'falls',
    pace: 'relaxed',
    interests: 'water,wildlife',
    budget: '300',
  });

  assert.deepEqual(parsed, {
    days: '7',
    destination: 'falls',
    pace: 'relaxed',
    interests: ['wildlife', 'water'],
    budget: '300',
  });
  assert.deepEqual(buildPlanQuery(parsed), {
    days: '7',
    destination: 'falls',
    pace: 'relaxed',
    interests: 'wildlife,water',
    budget: '300',
  });
});

test('query helpers fall back to safe defaults', () => {
  assert.deepEqual(parsePlanQuery({}), {
    days: String(DEFAULT_DAYS),
    destination: 'any',
    pace: 'balanced',
    interests: [],
    budget: '',
  });
  assert.equal(parsePlanQuery({ days: '9999' }).days, String(MAX_DAYS));
  assert.equal(parsePlanQuery({ pace: 'warp-speed' }).pace, 'balanced');
  assert.equal(parsePlanQuery({ budget: '-5' }).budget, '');
  assert.deepEqual(parsePlanQuery({ interests: 'unknown' }).interests, []);
});

test('the committed catalogue produces a usable plan with no dead links', () => {
  const snapshot = JSON.parse(
    readFileSync(new URL('../../content/snapshot.json', import.meta.url), 'utf8')
  );
  const result = planTrip(
    { days: 5, interests: ['wildlife'], pace: 'balanced' },
    snapshot
  );

  const attractionSlugs = new Set(snapshot.attractions.map((item) => item.slug));
  const tourSlugs = new Set(snapshot.tours.map((item) => item.slug));

  assert.ok(result.days.length === 5);

  for (const item of allItems(result)) {
    const slug = item.url.split('/').pop();
    assert.ok(
      item.type === 'attraction' ? attractionSlugs.has(slug) : tourSlugs.has(slug),
      `dead link: ${item.url}`
    );
  }
});
