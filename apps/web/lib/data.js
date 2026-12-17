import snapshot from '../content/snapshot.json';
import { API_BASE, ApiError, apiRequest, fetchJson } from '@visit-zimbabwe/shared/api';

export { API_BASE };

// Last known-good content committed by `npm run content:snapshot`. It is the
// build-time fallback so an API outage cannot silently publish an empty site.
const SNAPSHOT = snapshot || {};
const EMPTY_ALLOWED = process.env.ALLOW_EMPTY_CONTENT === '1';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function warn(message) {
  // eslint-disable-next-line no-console
  console.warn(`[content] ${message}`);
}

function fromSnapshot(key) {
  return Array.isArray(SNAPSHOT[key]) ? SNAPSHOT[key] : [];
}

function requireContent(name, rows, source) {
  if (rows.length > 0) return rows;

  if (!IS_PRODUCTION || EMPTY_ALLOWED) {
    warn(`${name} is empty (source: ${source}); continuing because this is not a production build`);
    return rows;
  }

  throw new Error(
    `[content] ${name} came back empty from the API and the snapshot (generated ` +
      `${SNAPSHOT.generatedAt || 'unknown'}) has no records. Refusing to publish an empty ` +
      `catalogue. Fix the API or run "npm run content:snapshot"; set ALLOW_EMPTY_CONTENT=1 ` +
      `only for an intentional content freeze.`
  );
}

// The API caps `limit` at 100, so walk every page.
async function fetchAllPages(path, resourceKey, pageSize = 100) {
  const results = [];
  let page = 1;
  let totalPages = 1;

  do {
    const data = await fetchJson(`${path}?page=${page}&limit=${pageSize}`);
    const pageData = data?.[resourceKey];

    if (!pageData) {
      throw new Error(`Unexpected response shape for ${path}`);
    }

    results.push(...(pageData.results || []));
    totalPages = pageData.totalPages || 1;
    page += 1;
  } while (page <= totalPages);

  return results;
}

export async function loadDestinations() {
  try {
    const data = await fetchJson('/v1/destinations?limit=100');
    const destinations = data.destinations?.results || [];

    if (destinations.length > 0) return destinations;
    warn('destinations API returned an empty list; using the snapshot');
  } catch (error) {
    warn(`destinations API failed (${error.message}); using the snapshot`);
  }

  return requireContent('destinations', fromSnapshot('destinations'), 'GET /v1/destinations');
}

export async function loadAttractionCategories() {
  try {
    const data = await fetchJson('/v1/attractions/categories');
    const categories = data.categories || [];

    if (categories.length > 0) return categories;
    warn('attraction categories API returned an empty list; using the snapshot');
  } catch (error) {
    warn(`attraction categories API failed (${error.message}); using the snapshot`);
  }

  return requireContent(
    'attraction categories',
    fromSnapshot('categories'),
    'GET /v1/attractions/categories'
  );
}

export async function loadAttraction() {
  let attractions = [];

  try {
    attractions = await fetchAllPages('/v1/attractions', 'attractions');
  } catch (error) {
    warn(`attractions API failed (${error.message}); using the snapshot`);
  }

  if (attractions.length === 0) attractions = fromSnapshot('attractions');
  attractions = requireContent('attractions', attractions, 'GET /v1/attractions');

  return {
    attractions,
    totalPages: Math.max(1, Math.ceil(attractions.length / 9)),
    currentPage: 1,
  };
}

export async function loadTours() {
  let tours = [];

  try {
    tours = await fetchAllPages('/v1/tours', 'tour');
  } catch (error) {
    warn(`tours API failed (${error.message}); using the snapshot`);
  }

  if (tours.length === 0) tours = fromSnapshot('tours');
  tours = requireContent('tours', tours, 'GET /v1/tours');

  return {
    tours,
    totalPages: Math.max(1, Math.ceil(tours.length / 9)),
    currentPage: 1,
  };
}

// A 404 from the API is authoritative (the record was deleted); only
// transport/5xx failures fall back to the snapshot.
export async function loadAttractionBySlug(slug) {
  if (!slug) return null;

  try {
    const data = await apiRequest(`/v1/attractions/attraction/${encodeURIComponent(slug)}`);
    if (data?.attraction) return data.attraction;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    warn(`attraction "${slug}" API failed (${error.message}); using the snapshot`);
  }

  return fromSnapshot('attractions').find((attraction) => attraction.slug === slug) || null;
}

export async function loadTourBySlug(slug) {
  if (!slug) return null;

  try {
    const data = await apiRequest(`/v1/tours/tour/${encodeURIComponent(slug)}`);
    if (data?.tour) return data.tour;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    warn(`tour "${slug}" API failed (${error.message}); using the snapshot`);
  }

  return fromSnapshot('tours').find((tour) => tour.slug === slug) || null;
}

export async function loadAttractionById(id) {
  if (!id) return null;

  try {
    const data = await apiRequest(`/v1/attractions/${encodeURIComponent(id)}`);
    if (data?.attraction) return data.attraction;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    warn(`attraction "${id}" API failed (${error.message}); using the snapshot`);
  }

  return fromSnapshot('attractions').find((attraction) => attraction.id === id) || null;
}

export async function loadRelatedAttractions(category, excludeId, limit = 4) {
  if (!category) return [];

  try {
    const query = new URLSearchParams({
      category,
      limit: String(limit),
      sortBy: 'ratingsAverage:desc',
    });
    const data = await fetchJson(`/v1/attractions?${query}`);
    const results = data.attractions?.results || [];

    if (results.length > 0) {
      return results.filter((attraction) => attraction.id !== excludeId).slice(0, limit);
    }
  } catch (error) {
    warn(`related attractions API failed (${error.message}); using the snapshot`);
  }

  return fromSnapshot('attractions')
    .filter((attraction) => attraction.category === category && attraction.id !== excludeId)
    .slice(0, limit);
}

export async function loadToursForAttraction(attractionId, excludeTourId) {
  if (!attractionId) return [];

  try {
    const data = await fetchJson(
      `/v1/tours?attraction=${encodeURIComponent(attractionId)}&sortBy=price:asc`
    );
    const results = data.tour?.results || [];

    if (results.length > 0) {
      return results.filter((tour) => tour.id !== excludeTourId);
    }
  } catch (error) {
    warn(`related tours API failed (${error.message}); using the snapshot`);
  }

  return fromSnapshot('tours')
    .filter((tour) => {
      const id = tour.attraction && typeof tour.attraction === 'object'
        ? tour.attraction.id
        : tour.attraction;
      return id === attractionId && tour.id !== excludeTourId;
    });
}
