// Small helpers for API ids. Responses expose `id` while some populated
// references still contain `_id`, so callers tolerate both.

const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

export function isObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

export function getId(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;

  if (typeof value === 'object') {
    if (typeof value.id === 'string') return value.id;
    if (typeof value._id === 'string') return value._id;
  }

  return null;
}
