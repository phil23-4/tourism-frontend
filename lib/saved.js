// Client-side saved attractions/tours. No account or server storage required.

export const SAVED_STORAGE_KEY = 'visit-zimbabwe:saved';
export const SAVED_EVENT = 'visit-zimbabwe:saved-changed';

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

export function toggleSaved(item, storage) {
  if (typeof window === 'undefined' && !storage) return [];

  const items = readSaved(storage);
  const next = isSavedIn(items, item)
    ? items.filter((entry) => !(entry.url === item.url && entry.type === item.type))
    : [item, ...items];

  try {
    const target = storage || window.localStorage;
    target.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(SAVED_EVENT));
    }
  } catch (error) {
    // Storage can be unavailable (private mode/quota); keep the in-memory result.
  }

  return next;
}
