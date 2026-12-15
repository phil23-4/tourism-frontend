import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addMonths,
  formatDisplayDate,
  formatMonthLabel,
  getMonthCells,
  parseIsoDate,
  toIsoDate,
} from '../../lib/calendar.js';

test('parseIsoDate accepts real calendar dates and rejects impossible ones', () => {
  const date = parseIsoDate('2026-12-15');

  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 11);
  assert.equal(date.getDate(), 15);
  assert.equal(toIsoDate(date), '2026-12-15');

  assert.equal(parseIsoDate('2026-02-30'), null);
  assert.equal(parseIsoDate('2026-13-01'), null);
  assert.equal(parseIsoDate('not-a-date'), null);
  assert.equal(parseIsoDate(''), null);
});

test('getMonthCells lays out a Sunday-first month grid and pads it to full weeks', () => {
  const december = getMonthCells(2026, 11);

  assert.equal(december.length, 35);
  assert.equal(december[0], null);
  assert.equal(december[1], null);
  assert.equal(toIsoDate(december[2]), '2026-12-01');
  assert.equal(toIsoDate(december[32]), '2026-12-31');
  assert.deepEqual(december.slice(33), [null, null]);

  const leapFebruary = getMonthCells(2024, 1);

  assert.equal(leapFebruary.length, 35);
  assert.equal(leapFebruary.filter(Boolean).length, 29);
  assert.equal(toIsoDate(leapFebruary[4]), '2024-02-01');
  assert.equal(toIsoDate(leapFebruary[32]), '2024-02-29');
});

test('addMonths rolls over years in both directions', () => {
  assert.deepEqual(addMonths(2026, 11, 1), { year: 2027, month: 0 });
  assert.deepEqual(addMonths(2026, 0, -1), { year: 2025, month: 11 });
});

test('date labels use the long editorial format', () => {
  assert.equal(formatDisplayDate('2026-12-15'), 'December 15, 2026');
  assert.equal(formatDisplayDate('not-a-date'), '');
  assert.equal(formatMonthLabel(2026, 11), 'December 2026');
});
