import { API_BASE, fetchJson } from './api.js';

export { API_BASE };

// The API caps `limit` at 100, so walk every page to avoid silently showing
// only the first page of content.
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
    // Response: { status, destinations: { results, ... } }
    const data = await fetchJson('/v1/destinations?limit=100');
    return data.destinations?.results || [];
  } catch (error) {
    console.error(`Error loading destinations from ${API_BASE}:`, error.message);
    return [];
  }
}

export async function loadAttractionCategories() {
  try {
    // Response: { status, results, categories: [...] }
    const data = await fetchJson('/v1/attractions/categories');
    return data.categories || [];
  } catch (error) {
    console.error(
      `Error loading attraction categories from ${API_BASE}:`,
      error.message
    );
    return [];
  }
}

export async function loadAttraction() {
  try {
    // Response: { status, attractions: { results, ... } }
    const attractions = await fetchAllPages('/v1/attractions', 'attractions');

    return {
      attractions,
      totalPages: Math.max(1, Math.ceil(attractions.length / 9)),
      currentPage: 1,
    };
  } catch (error) {
    console.error(`Error loading attractions from ${API_BASE}:`, error.message);
    return {
      attractions: [],
      totalPages: 1,
      currentPage: 1,
    };
  }
}

export async function loadTours() {
  try {
    // Response: { status, tour: { results, ... } }
    const tours = await fetchAllPages('/v1/tours', 'tour');

    return {
      tours,
      totalPages: Math.max(1, Math.ceil(tours.length / 9)),
      currentPage: 1,
    };
  } catch (error) {
    console.error(`Error loading tours from ${API_BASE}:`, error.message);
    return { tours: [], totalPages: 1, currentPage: 1 };
  }
}
