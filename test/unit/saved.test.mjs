import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isSavedIn,
  readSaved,
  toggleSaved,
} from '../../lib/saved.js';

function memoryStorage(initial = null) {
  const data = new Map();
  if (initial) data.set('visit-zimbabwe:saved', initial);
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

const item = {
  type: 'attraction',
  id: 'a1',
  title: 'Victoria Falls',
  url: '/attractions/victoria-falls',
};

test('toggleSaved adds and removes an item', () => {
  const storage = memoryStorage();
  assert.deepEqual(readSaved(storage), []);

  const added = toggleSaved(item, storage);
  assert.equal(added.length, 1);
  assert.equal(isSavedIn(added, item), true);

  const removed = toggleSaved(item, storage);
  assert.deepEqual(removed, []);
  assert.equal(isSavedIn(removed, item), false);
});

test('readSaved ignores malformed storage', () => {
  assert.deepEqual(readSaved(memoryStorage('not json')), []);
  assert.deepEqual(readSaved(memoryStorage(JSON.stringify({ nope: true }))), []);
});

test('saved items are de-duplicated by type and url', () => {
  const storage = memoryStorage(JSON.stringify([item, { ...item, title: 'Duplicate' }]));
  const toggled = toggleSaved(item, storage);
  assert.deepEqual(toggled, []);
});
