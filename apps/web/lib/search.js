// Pure search helpers shared by the /api/search route and its tests.

function normalize(value) {
  return String(value || '').toLowerCase();
}

function matches(haystack, needle) {
  return normalize(haystack).includes(needle);
}

function score(fields, query) {
  let value = 0;
  for (const field of fields) {
    const text = normalize(field);
    if (!text) continue;
    if (text === query) value += 100;
    else if (text.startsWith(query)) value += 50;
    else if (text.includes(query)) value += 20;
  }
  return value;
}

export function searchContent(
  { attractions = [], tours = [], destinations = [] } = {},
  rawQuery,
  limit = 5
) {
  const query = normalize(rawQuery).trim();
  if (query.length < 2) {
    return { attractions: [], tours: [], destinations: [] };
  }

  const attractionResults = attractions
    .map((attraction) => ({
      attraction,
      score: score(
        [
          attraction.attractionName,
          attraction.category,
          attraction.summary,
          attraction.destination?.name,
        ],
        query
      ),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.attraction.attractionName.localeCompare(b.attraction.attractionName))
    .slice(0, limit)
    .map(({ attraction }) => ({
      type: 'attraction',
      id: attraction.id,
      title: attraction.attractionName,
      subtitle: attraction.category || attraction.destination?.name || '',
      url: `/attractions/${attraction.slug}`,
      image: attraction.mainImage?.url || null,
    }));

  const tourResults = tours
    .map((tour) => ({
      tour,
      score: score([tour.name, tour.category, tour.summary, tour.description], query),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.tour.name.localeCompare(b.tour.name))
    .slice(0, limit)
    .map(({ tour }) => ({
      type: 'tour',
      id: tour.id,
      title: tour.name,
      subtitle: tour.category || tour.summary || '',
      url: `/tours/${tour.slug}`,
      image: tour.mainImage?.url || null,
    }));

  const destinationResults = destinations
    .map((destination) => {
      const keywords = Array.isArray(destination.keywords)
        ? destination.keywords
        : String(destination.keywords || '')
            .split(',')
            .map((keyword) => keyword.trim())
            .filter(Boolean);

      return {
        destination,
        score: score(
          [destination.name, destination.summary, destination.description, ...keywords],
          query
        ),
      };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.destination.name.localeCompare(b.destination.name))
    .slice(0, limit)
    .map(({ destination }) => ({
      type: 'destination',
      id: destination.id,
      title: destination.name,
      subtitle: destination.summary || 'Destination',
      url: `/attractions?region=${destination.id}`,
      image: destination.cover?.url || null,
    }));

  return {
    attractions: attractionResults,
    tours: tourResults,
    destinations: destinationResults,
  };
}
