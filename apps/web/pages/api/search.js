import snapshot from '../../content/snapshot.json';
import { loadAttraction, loadDestinations, loadTours } from '../../lib/data';
import { searchContent } from '../../lib/search';

const CACHE_TTL_MS = 5 * 60 * 1000;
// Seed from the committed snapshot so the first search is instant; refresh from
// the API after the TTL and fall back to this snapshot on failure.
let cache = {
  attractions: snapshot.attractions || [],
  tours: snapshot.tours || [],
  destinations: snapshot.destinations || [],
};
let cachedAt = Date.now();

async function getCatalogue() {
  if (cache && Date.now() - cachedAt < CACHE_TTL_MS) return cache;

  try {
    const [attractionsData, toursData, destinations] = await Promise.all([
      loadAttraction(),
      loadTours(),
      loadDestinations(),
    ]);

    cache = {
      attractions: attractionsData.attractions || cache.attractions,
      tours: toursData.tours || cache.tours,
      destinations: destinations || cache.destinations,
    };
    cachedAt = Date.now();
  } catch (error) {
    console.warn('[search] catalogue refresh failed; using snapshot', error.message);
  }

  return cache;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const query = Array.isArray(req.query.q) ? req.query.q[0] : req.query.q;
  if (!query || query.trim().length < 2) {
    return res.status(200).json({ attractions: [], tours: [], destinations: [] });
  }

  try {
    const catalogue = await getCatalogue();
    const results = searchContent(catalogue, query, 5);
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json(results);
  } catch (error) {
    console.error('[search] failed', error);
    return res.status(200).json({ attractions: [], tours: [], destinations: [] });
  }
}
