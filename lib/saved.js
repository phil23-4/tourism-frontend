// Client-side saved attractions/tours. No account or server storage required.

export const SAVED_STORAGE_KEY = 'visit-zimbabwe:saved';
export const SAVED_EVENT = 'visit-zimbabwe:saved-changed';
export const WISHLIST_NOTICE_EVENT = 'visit-zimbabwe:wishlist-notice';

export function readSaved(storage) {
  if (typeof window === 'undefined' && !storage) return [];

  try {
    const target = storage || window.localStorage;
    const raw = target.getItem(SAVED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item?.url && item?.title) : [];
  } catch (error) {
    return [];
  }
}

export function isSavedIn(items, item) {
  return items.some((entry) => entry.url === item.url && entry.type === item.type);
}

export function savedTypeLabel(type) {
  if (type === 'tour') return 'Tour';
  if (type === 'experience') return 'Experience';
  return 'Attraction';
}

// Derive a saveable item from a card's detail-page href. Only attraction and
// tour detail links become wishlist items; destination and editorial cards are
// left alone.
export function wishlistItemFromHref({ href, title, subtitle = '', image = null, id }) {
  if (!href || !title || typeof href !== 'string') return null;

  const match = href.match(/^\/(attractions|tours)\/([^/?#]+)/);

  if (!match) return null;

  return {
    type: match[1] === 'tours' ? 'tour' : 'attraction',
    id: id || match[2],
    title,
    subtitle,
    url: href,
    image: image || null,
  };
}

export function toggleSaved(item, storage) {
  if (typeof window === 'undefined' && !storage) return [];

  const items = readSaved(storage);
  const wasSaved = isSavedIn(items, item);
  const next = wasSaved
    ? items.filter((entry) => !(entry.url === item.url && entry.type === item.type))
    : [item, ...items];

  try {
    const target = storage || window.localStorage;
    target.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(SAVED_EVENT));
      window.dispatchEvent(
        new CustomEvent(WISHLIST_NOTICE_EVENT, {
          detail: { action: wasSaved ? 'removed' : 'added', item },
        })
      );
    }
  } catch (error) {
    // Storage can be unavailable (private mode/quota); keep the in-memory result.
  }

  return next;
}
