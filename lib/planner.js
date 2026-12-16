// Deterministic trip planner.
//
// The planner only uses the Visit Zimbabwe catalogue (destinations, attractions
// and tours). It scores real catalogue entries against the traveller's
// interests and schedules them into days with transparent rules — no LLM, no
// randomness. The same input and catalogue always produce the same plan, and
// every stop links to a real catalogue page.

export const MIN_DAYS = 1;
export const MAX_DAYS = 21;
export const DEFAULT_DAYS = 5;

export const INTEREST_TAGS = [
  {
    id: 'wildlife',
    label: 'Wildlife & safari',
    terms: [
      'wildlife',
      'safari',
      'game drive',
      'game',
      'elephant',
      'rhino',
      'walking safari',
      'national park',
      'big five',
      'animal',
      'bird',
    ],
  },
  {
    id: 'water',
    label: 'Waterfalls & rivers',
    terms: [
      'waterfall',
      'falls',
      'river',
      'zambezi',
      'lake',
      'cruise',
      'canoe',
      'fishing',
      'houseboat',
      'dam',
      'rapids',
    ],
  },
  {
    id: 'heritage',
    label: 'Culture & heritage',
    terms: [
      'heritage',
      'culture',
      'museum',
      'gallery',
      'ruins',
      'rock art',
      'shona',
      'archaeology',
      'history',
      'city tour',
      'monument',
    ],
  },
  {
    id: 'adventure',
    label: 'Adventure & hiking',
    terms: [
      'adventure',
      'bungee',
      'hike',
      'hiking',
      'mountain',
      'climb',
      'summit',
      'difficult',
      'pool',
      'rafting',
    ],
  },
  {
    id: 'nature',
    label: 'Nature & landscapes',
    terms: [
      'landscape',
      'mountain',
      'hills',
      'rainforest',
      'garden',
      'park',
      'wilderness',
      'nature',
      'falls',
      'lake',
    ],
  },
  {
    id: 'relax',
    label: 'Lake & relaxation',
    terms: [
      'cruise',
      'houseboat',
      'lake',
      'garden',
      'pool',
      'fishing',
      'walk',
      'boat',
    ],
  },
];

export const PACE_OPTIONS = [
  {
    id: 'relaxed',
    label: 'Relaxed',
    itemsPerDay: 1,
    hint: 'One main experience a day, with time to slow down.',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    itemsPerDay: 2,
    hint: 'Two experiences a day, with breathing room.',
  },
  {
    id: 'active',
    label: 'Active',
    itemsPerDay: 3,
    hint: 'Three experiences a day for full days.',
  },
];

export const DEFAULT_PLAN_FORM = {
  days: String(DEFAULT_DAYS),
  destination: 'any',
  pace: 'balanced',
  interests: [],
  budget: '',
};

const PACE_BY_ID = new Map(PACE_OPTIONS.map((option) => [option.id, option]));
const INTEREST_BY_ID = new Map(INTEREST_TAGS.map((tag) => [tag.id, tag]));

function clampDays(value) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return DEFAULT_DAYS;
  return Math.min(MAX_DAYS, Math.max(MIN_DAYS, parsed));
}

function normalizePace(value) {
  return PACE_BY_ID.has(value) ? value : DEFAULT_PLAN_FORM.pace;
}

function normalizeBudget(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed * 100) / 100;
}

function normalizeInterests(value) {
  const raw = Array.isArray(value) ? value : String(value || '').split(',');
  const selected = new Set(
    raw
      .map((entry) => String(entry).trim())
      .filter((entry) => entry.length > 0)
  );
  // Preserve the catalogue's tag order so the same selections always score
  // and render identically, regardless of click order.
  return INTEREST_TAGS.filter((tag) => selected.has(tag.id)).map((tag) => tag.id);
}

function collectDestinations(catalogue = {}) {
  const byId = new Map();

  for (const destination of catalogue.destinations || []) {
    if (destination?.id) byId.set(String(destination.id), destination);
  }

  // Tour destination is derived from the attraction, so make sure an
  // attraction-only catalogue still has a destination to group by.
  for (const attraction of catalogue.attractions || []) {
    const destination = attraction?.destination;
    if (destination?.id && !byId.has(String(destination.id))) {
      byId.set(String(destination.id), {
        ...destination,
        slug: destination.slug || destination.id,
      });
    }
  }

  return [...byId.values()];
}

function resolveDestination(destinations, value) {
  const key = String(value || '').trim();
  if (!key || key.toLowerCase() === 'any' || key.toLowerCase() === 'all') return null;

  const lookup = new Map();
  for (const destination of destinations) {
    if (destination.id) lookup.set(String(destination.id), destination);
    if (destination.slug) lookup.set(String(destination.slug), destination);
    if (destination.name) lookup.set(String(destination.name).toLowerCase(), destination);
  }

  return lookup.get(key) || lookup.get(key.toLowerCase()) || null;
}

function pickDestination(destination) {
  if (!destination) return null;
  return {
    id: destination.id,
    name: destination.name,
    slug: destination.slug || destination.id,
  };
}

function imageUrl(entity) {
  return (
    entity.mainImage?.url ||
    entity.images?.find((image) => image?.url)?.url ||
    null
  );
}

function priceLabelFor(item) {
  if (item.type === 'attraction') {
    return item.isFree ? 'Free entry' : 'Entry fee applies';
  }
  if (typeof item.price === 'number') {
    const amount = Number.isInteger(item.price) ? item.price : item.price.toFixed(2);
    return `$${amount} per person`;
  }
  return 'Price on request';
}

function buildCandidateItems(catalogue, destinations) {
  const destinationById = new Map(
    destinations.map((destination) => [String(destination.id), destination])
  );
  const attractions = (catalogue.attractions || []).filter((item) => item?.slug);
  const attractionById = new Map(
    attractions.map((attraction) => [String(attraction.id), attraction])
  );
  const items = [];

  for (const attraction of attractions) {
    const destination = destinationById.get(String(attraction.destination?.id));
    if (!destination) continue;

    items.push({
      key: `attraction:${attraction.id}`,
      type: 'attraction',
      id: attraction.id,
      title: attraction.attractionName || 'Attraction',
      slug: attraction.slug,
      url: `/attractions/${attraction.slug}`,
      category: attraction.category || 'Attraction',
      summary: attraction.summary || '',
      description: attraction.description || '',
      image: imageUrl(attraction),
      rating: Number(attraction.ratingsAverage) || 0,
      price: null,
      isFree: Boolean(attraction.isAccessibleForFree),
      durationDays: 1,
      difficulty: '',
      destinationId: destination.id,
      destinationName: destination.name,
      destinationKeywords: (destination.keywords || []).join(' '),
    });
  }

  for (const tour of catalogue.tours || []) {
    if (!tour?.slug) continue;
    const attraction = attractionById.get(String(tour.attraction));
    const destination = destinationById.get(String(attraction?.destination?.id));
    if (!destination) continue;

    const rawPrice = tour.priceDiscount ?? tour.price;
    const parsedPrice = Number(rawPrice);

    items.push({
      key: `tour:${tour.id}`,
      type: 'tour',
      id: tour.id,
      title: tour.name || 'Tour',
      slug: tour.slug,
      url: `/tours/${tour.slug}`,
      category: tour.category || 'Tour',
      summary: tour.summary || '',
      description: tour.description || '',
      image: imageUrl(tour),
      rating: Number(tour.ratingsAverage) || 0,
      price: Number.isFinite(parsedPrice) ? parsedPrice : null,
      isFree: false,
      durationDays: Math.max(1, Math.round(Number(tour.duration) || 1)),
      difficulty: tour.difficulty || '',
      destinationId: destination.id,
      destinationName: destination.name,
      destinationKeywords: (destination.keywords || []).join(' '),
    });
  }

  return items;
}

function scoreItem(item, tags) {
  const primaryText = `${item.title} ${item.category}`.toLowerCase();
  const secondaryText = `${item.summary} ${item.description} ${item.destinationKeywords}`.toLowerCase();
  let score = item.rating;
  const matchedInterests = [];

  for (const tag of tags) {
    let hits = 0;
    for (const term of tag.terms) {
      const needle = term.toLowerCase();
      if (primaryText.includes(needle)) hits += 3;
      else if (secondaryText.includes(needle)) hits += 1;
    }
    if (hits > 0) {
      score += hits;
      matchedInterests.push(tag.label);
    }
  }

  return { score, matchedInterests };
}

function compareItems(a, b) {
  if (b.score !== a.score) return b.score - a.score;
  if (b.rating !== a.rating) return b.rating - a.rating;
  if (a.durationDays !== b.durationDays) return a.durationDays - b.durationDays;
  if (a.title === b.title) return 0;
  return a.title < b.title ? -1 : 1;
}

function scoreDestination(destination, items, tags) {
  const topItems = [...items].sort(compareItems).slice(0, 3);
  const itemScore = topItems.reduce((total, item) => total + item.score, 0);
  const text = [
    destination.name,
    destination.summary,
    destination.description,
    ...(destination.keywords || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  let keywordHits = 0;

  for (const tag of tags) {
    for (const term of tag.terms) {
      if (text.includes(term.toLowerCase())) keywordHits += 1;
    }
  }

  return itemScore + keywordHits * 2;
}

function capacityFor(items, perDay) {
  const longest = items.reduce((longestItem, item) => Math.max(longestItem, item.durationDays), 1);
  return Math.max(Math.ceil(items.length / perDay), longest);
}

function toEntry(item, extra) {
  return {
    key: item.key,
    type: item.type,
    id: item.id,
    title: item.title,
    category: item.category,
    summary: item.summary,
    image: item.image,
    url: item.url,
    price: item.price,
    priceLabel: priceLabelFor(item),
    isFree: item.isFree,
    rating: item.rating,
    difficulty: item.difficulty,
    durationDays: item.durationDays,
    destinationId: item.destinationId,
    destinationName: item.destinationName,
    matchedInterests: item.matchedInterests,
    ...extra,
  };
}

function scheduleBlock(blockDays, blockItems, perDay, budget) {
  const daySlots = Array.from({ length: blockDays }, () => ({ items: [], full: false }));
  const ordered = [...blockItems].sort(compareItems);
  const multiDay = ordered.filter((item) => item.durationDays > 1);
  const singleDay = ordered.filter((item) => item.durationDays === 1);
  let remainingBudget = budget;

  const canAfford = (item) =>
    remainingBudget === null || item.price === null || item.price <= remainingBudget;
  const charge = (item) => {
    if (remainingBudget !== null && item.price !== null) {
      remainingBudget -= item.price;
    }
  };

  // Multi-day tours are the hardest constraint, so place them first on empty
  // days and mark those days as full.
  for (const item of multiDay) {
    if (!canAfford(item)) continue;
    const duration = item.durationDays;
    if (duration > blockDays) continue;

    let start = -1;
    for (let index = 0; index + duration <= blockDays; index += 1) {
      let fits = true;
      for (let offset = 0; offset < duration; offset += 1) {
        const slot = daySlots[index + offset];
        if (slot.full || slot.items.length > 0) {
          fits = false;
          break;
        }
      }
      if (fits) {
        start = index;
        break;
      }
    }

    if (start === -1) continue;
    for (let offset = 0; offset < duration; offset += 1) {
      const slot = daySlots[start + offset];
      slot.full = true;
      slot.items.push(toEntry(item, { partIndex: offset + 1, partCount: duration }));
    }
    charge(item);
  }

  for (const item of singleDay) {
    if (!canAfford(item)) continue;
    const slot = daySlots.find((entry) => !entry.full && entry.items.length < perDay);
    if (!slot) break;
    slot.items.push(toEntry(item, { partIndex: 1, partCount: 1 }));
    charge(item);
  }

  return { daySlots, remainingBudget };
}

function emptyResult({ days, destination, pace, budget, perDay }) {
  return {
    input: {
      days,
      destination: pickDestination(destination),
      interests: [],
      pace,
      budget,
      perDay,
    },
    days: [],
    bases: [],
    estimatedTourCost: 0,
    uniqueActivities: 0,
    freeDays: 0,
    selectedInterestLabels: [],
    matchedInterestLabels: [],
    notes: [],
  };
}

/**
 * Build a deterministic, day-by-day itinerary from the public catalogue.
 *
 * @param {{days?: number|string, destination?: string, interests?: string[], pace?: string, budget?: number|string}} input
 * @param {{destinations?: object[], attractions?: object[], tours?: object[]}} catalogue
 */
export function planTrip(input = {}, catalogue = {}) {
  const destinations = collectDestinations(catalogue);
  const selectedDestination = resolveDestination(destinations, input.destination);
  const days = clampDays(input.days);
  const interests = normalizeInterests(input.interests);
  const pace = normalizePace(input.pace);
  const budget = normalizeBudget(input.budget);
  const perDay = PACE_BY_ID.get(pace).itemsPerDay;
  const tags = interests.map((id) => INTEREST_BY_ID.get(id)).filter(Boolean);
  const candidates = buildCandidateItems(catalogue, destinations);

  // Ignore tours we cannot fit in the available days or afford as a single
  // purchase before ranking destinations.
  const usable = candidates.filter(
    (item) =>
      item.durationDays <= days &&
      (budget === null || item.price === null || item.price <= budget)
  );
  const scored = usable.map((item) => ({
    ...item,
    ...scoreItem(item, tags),
  }));

  if (scored.length === 0) {
    const result = emptyResult({ days, destination: selectedDestination, pace, budget, perDay });
    result.input.interests = interests;
    result.selectedInterestLabels = tags.map((tag) => tag.label);
    result.notes = [
      'No experiences in the catalogue match this request yet. Try fewer days, another destination, a higher budget or a different pace.',
    ];
    return result;
  }

  let groups = destinations.map((destination) => {
    const destinationItems = scored.filter(
      (item) => String(item.destinationId) === String(destination.id)
    );
    return {
      destination,
      items: destinationItems,
      score: destinationItems.length > 0 ? scoreDestination(destination, destinationItems, tags) : -1,
    };
  });

  groups = groups
    .filter((group) => group.items.length > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.destination.name === b.destination.name) return 0;
      return a.destination.name < b.destination.name ? -1 : 1;
    });

  let blocks = [];

  if (selectedDestination) {
    const group = groups.find(
      (entry) => String(entry.destination.id) === String(selectedDestination.id)
    );
    if (group) blocks = [{ group, days }];
  } else {
    let remaining = days;

    for (const group of groups) {
      if (remaining <= 0) break;
      const blockDays = Math.min(remaining, capacityFor(group.items, perDay));
      if (blockDays <= 0) continue;
      blocks.push({ group, days: blockDays });
      remaining -= blockDays;
    }

    if (remaining > 0 && blocks.length > 0) {
      blocks[0].days += remaining;
    }
  }

  if (blocks.length === 0) {
    const result = emptyResult({ days, destination: selectedDestination, pace, budget, perDay });
    result.input.interests = interests;
    result.selectedInterestLabels = tags.map((tag) => tag.label);
    result.notes = [
      'No experiences in the catalogue match that destination yet. Try another destination or let us choose for you.',
    ];
    return result;
  }

  let remainingBudget = budget;
  let dayNumber = 1;
  const dayPlans = [];
  const bases = [];

  for (const block of blocks) {
    const scheduled = scheduleBlock(block.days, block.group.items, perDay, remainingBudget);
    remainingBudget = scheduled.remainingBudget;

    for (const slot of scheduled.daySlots) {
      dayPlans.push({
        day: dayNumber,
        destination: pickDestination(block.group.destination),
        items: slot.items,
        free: slot.items.length === 0,
      });
      dayNumber += 1;
    }

    bases.push({
      ...pickDestination(block.group.destination),
      days: block.days,
    });
  }

  const seen = new Set();
  const matchedLabels = new Set();
  let estimatedTourCost = 0;

  for (const dayPlan of dayPlans) {
    for (const entry of dayPlan.items) {
      if (seen.has(entry.key)) continue;
      seen.add(entry.key);
      estimatedTourCost += entry.type === 'tour' && typeof entry.price === 'number' ? entry.price : 0;
      for (const label of entry.matchedInterests || []) matchedLabels.add(label);
    }
  }

  const matchedInterestLabels = INTEREST_TAGS.filter((tag) =>
    matchedLabels.has(tag.label)
  ).map((tag) => tag.label);
  const selectedInterestLabels = tags.map((tag) => tag.label);
  const freeDays = dayPlans.filter((dayPlan) => dayPlan.free).length;
  const notes = [];

  notes.push(
    'Every stop comes from the Visit Zimbabwe catalogue. Opening hours, live availability, prices and travel times are not checked — confirm details before booking.'
  );

  if (bases.length > 1) {
    notes.push(
      `This route changes base ${bases.length - 1} time${bases.length - 1 === 1 ? '' : 's'}. Add transfer time between regions when you book.`
    );
  }

  if (budget === null) {
    notes.push(
      'Tour prices are per person. Attraction entry fees, meals, accommodation and transfers are not included.'
    );
  } else {
    notes.push(
      `Tours in this plan cost about $${estimatedTourCost} per person against your $${budget} budget. Attraction entry fees are not included.`
    );
  }

  if (freeDays > 0) {
    notes.push(
      `${freeDays} day${freeDays === 1 ? ' is' : 's are'} left free because the catalogue has fewer matching experiences for this trip. Try a longer stay elsewhere, another destination or a more active pace.`
    );
  }

  if (tags.length === 0) {
    notes.push('No interests selected, so places are ordered by visitor rating.');
  } else if (matchedInterestLabels.length === 0) {
    notes.push(
      'Nothing in the catalogue directly matches those interests, so this plan leans on our highest-rated places.'
    );
  }

  return {
    input: {
      days,
      destination: pickDestination(selectedDestination),
      interests,
      pace,
      budget,
      perDay,
    },
    days: dayPlans,
    bases,
    estimatedTourCost,
    uniqueActivities: seen.size,
    freeDays,
    selectedInterestLabels,
    matchedInterestLabels,
    notes,
  };
}

/**
 * Read the shareable URL query into the shape used by the planner form.
 */
export function parsePlanQuery(query = {}) {
  const read = (key) => (Array.isArray(query[key]) ? query[key][0] : query[key]);
  const budget = normalizeBudget(read('budget'));

  return {
    days: String(clampDays(read('days'))),
    destination: read('destination') ? String(read('destination')) : DEFAULT_PLAN_FORM.destination,
    pace: normalizePace(read('pace')),
    interests: normalizeInterests(read('interests')),
    budget: budget === null ? '' : String(budget),
  };
}

/**
 * Serialize the planner form into query parameters so a plan can be shared
 * and restored on refresh.
 */
export function buildPlanQuery(form = {}) {
  const days = clampDays(form.days);
  const interests = normalizeInterests(form.interests);
  const budget = normalizeBudget(form.budget);
  const destination = form.destination ? String(form.destination) : DEFAULT_PLAN_FORM.destination;

  const query = {
    days: String(days),
    destination,
    pace: normalizePace(form.pace),
  };

  if (interests.length > 0) query.interests = interests.join(',');
  if (budget !== null) query.budget = String(budget);

  return query;
}
