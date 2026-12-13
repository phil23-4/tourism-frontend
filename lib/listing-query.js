// Serialise listing filters/sort/search/page to shareable URL parameters.

const PARAM_TO_INTERNAL = { region: 'location' };

function first(value) {
  return Array.isArray(value) ? value[0] : value;
}

function csv(value) {
  return String(value || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

export function parseListingQuery(query = {}, keys = []) {
  const filters = {};

  for (const key of keys) {
    const raw = first(query[key]);
    if (!raw) continue;
    const values = csv(raw);
    if (values.length === 0) continue;
    const internalKey = PARAM_TO_INTERNAL[key] || key;
    filters[internalKey] =
      key === 'distance'
        ? { [values[0]]: true }
        : Object.fromEntries(values.map((value) => [value, true]));
  }

  const pageValue = Number.parseInt(first(query.page) || '1', 10);

  return {
    filters,
    searchQuery: first(query.q) || '',
    sort: first(query.sort) || '',
    page: Number.isFinite(pageValue) && pageValue > 0 ? pageValue : 1,
  };
}

export function toListingQuery(
  { filters = {}, searchQuery = '', sort = '', page = 1 },
  keys = []
) {
  const params = new URLSearchParams();

  if (searchQuery) params.set('q', searchQuery);
  if (sort) params.set('sort', sort);
  if (page > 1) params.set('page', String(page));

  for (const key of keys) {
    const internalKey = PARAM_TO_INTERNAL[key] || key;
    const group = filters?.[internalKey] || {};
    const values = Object.entries(group)
      .filter(([, active]) => active)
      .map(([value]) => value);

    if (values.length === 0) continue;
    params.set(key, key === 'distance' ? values[0] : values.join(','));
  }

  return params;
}
