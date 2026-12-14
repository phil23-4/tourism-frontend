import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isSavedIn,
  readSaved,
  savedTypeLabel,
  toggleSaved,
  WISHLIST_NOTICE_EVENT,
  wishlistItemFromHref,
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

test('wishlistItemFromHref derives attraction and tour items from detail links', () => {
  const attraction = wishlistItemFromHref({
    href: '/attractions/victoria-falls',
    title: 'Victoria Falls',
    subtitle: 'Waterfall',
    image: 'https://res.cloudinary.com/demo/falls.jpg',
  });

  assert.deepEqual(attraction, {
    type: 'attraction',
    id: 'victoria-falls',
    title: 'Victoria Falls',
    subtitle: 'Waterfall',
    url: '/attractions/victoria-falls',
    image: 'https://res.cloudinary.com/demo/falls.jpg',
  });

  const tour = wishlistItemFromHref({
    href: '/tours/rainforest-walk?from=home',
    title: 'Rainforest Walk',
  });

  assert.equal(tour.type, 'tour');
  assert.equal(tour.url, '/tours/rainforest-walk?from=home');
});

test('wishlistItemFromHref ignores listing and editorial links', () => {
  assert.equal(
    wishlistItemFromHref({ href: '/attractions?region=1', title: 'Places' }),
    null
  );
  assert.equal(wishlistItemFromHref({ href: '/contact', title: 'Contact' }), null);
  assert.equal(wishlistItemFromHref({ href: '', title: 'Nothing' }), null);
});

test('savedTypeLabel covers tours, experiences and attractions', () => {
  assert.equal(savedTypeLabel('tour'), 'Tour');
  assert.equal(savedTypeLabel('experience'), 'Experience');
  assert.equal(savedTypeLabel('attraction'), 'Attraction');
  assert.equal(savedTypeLabel(undefined), 'Attraction');
});

test('toggleSaved announces add and remove for wishlist feedback', () => {
  const storage = memoryStorage();
  const events = [];
  const originalWindow = globalThis.window;

  globalThis.window = {
    localStorage: storage,
    dispatchEvent: (event) => events.push(event),
  };

  try {
    toggleSaved(item, storage);
    toggleSaved(item, storage);
  } finally {
    globalThis.window = originalWindow;
  }

  const notices = events.filter((event) => event.type === WISHLIST_NOTICE_EVENT);

  assert.deepEqual(
    notices.map((event) => event.detail.action),
    ['added', 'removed']
  );
  assert.equal(notices[0].detail.item.title, 'Victoria Falls');
});
