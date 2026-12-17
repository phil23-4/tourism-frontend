// Content administration helpers shared by the admin BFF and browser UI.
//
// The API owns slugs, media uploads, cascades and cross-record validation.
// These helpers mirror its list/search rules, parse form strings and normalise
// destination, attraction and tour form payloads for the admin screens.

export const CONTENT_PAGE_SIZE = 10;
export const CONTENT_MAX_PAGE_SIZE = 100;

// Vercel caps a serverless request body at roughly 4.5 MB. Keep the combined
// content upload comfortably below that so the BFF can receive and forward it.
export const CONTENT_UPLOAD_MAX_BYTES = 4 * 1024 * 1024;

export const CONTENT_IMAGE_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
]);

export const DESTINATION_SORT_OPTIONS = Object.freeze([
  { value: 'name:asc', label: 'Name A–Z' },
  { value: 'name:desc', label: 'Name Z–A' },
]);

export const ATTRACTION_SORT_OPTIONS = Object.freeze([
  { value: 'attractionName:asc', label: 'Name A–Z' },
  { value: 'attractionName:desc', label: 'Name Z–A' },
  { value: 'ratingsAverage:desc', label: 'Highest rated' },
  { value: 'category:asc', label: 'Category' },
]);

export const TOUR_SORT_OPTIONS = Object.freeze([
  { value: 'name:asc', label: 'Name A–Z' },
  { value: 'name:desc', label: 'Name Z–A' },
  { value: 'price:asc', label: 'Price low to high' },
  { value: 'price:desc', label: 'Price high to low' },
  { value: 'duration:asc', label: 'Shortest first' },
  { value: 'duration:desc', label: 'Longest first' },
  { value: 'ratingsAverage:desc', label: 'Highest rated' },
]);

export const TOUR_DIFFICULTIES = Object.freeze([
  'easy',
  'medium',
  'difficult',
]);

export const TOUR_DIFFICULTY_LABELS = Object.freeze({
  easy: 'Easy',
  medium: 'Medium',
  difficult: 'Difficult',
});

export const TOUR_CURRENCIES = Object.freeze(['USD', 'ZiG']);

export const TOUR_NAME_MIN_LENGTH = 10;
export const TOUR_NAME_MAX_LENGTH = 40;
export const CONTENT_REASON_MAX_LENGTH = 500;

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DESTINATION_SORT_PATTERN = /^(name|createdAt|slug):(asc|desc)$/;
const ATTRACTION_SORT_PATTERN =
  /^(attractionName|category|ratingsAverage|createdAt):(asc|desc)$/;
const TOUR_SORT_PATTERN =
  /^(ratingsAverage|attraction|difficulty|duration|maxGroupSize|price|priceDiscount|currency|name|category):(asc|desc)$/;

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function parsePagination(raw, maxLimit = CONTENT_MAX_PAGE_SIZE) {
  const errors = {};
  const page =
    raw.page === undefined || raw.page === null || raw.page === ''
      ? 1
      : Number(raw.page);
  const limit =
    raw.limit === undefined || raw.limit === null || raw.limit === ''
      ? CONTENT_PAGE_SIZE
      : Number(raw.limit);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > maxLimit) {
    errors.limit = `Choose between 1 and ${maxLimit} items per page`;
  }

  return { errors, page, limit };
}

function parseNumber(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;

  const text = String(value).trim();
  if (!text) return null;

  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

function validateLatitude(value, errors, key = 'latitude', label = 'latitude') {
  const latitude = parseNumber(value);

  if (
    latitude === null ||
    latitude < -90 ||
    latitude > 90
  ) {
    errors[key] = `Enter a ${label} between -90 and 90`;
    return null;
  }

  return latitude;
}

function validateLongitude(value, errors, key = 'longitude', label = 'longitude') {
  const longitude = parseNumber(value);

  if (
    longitude === null ||
    longitude < -180 ||
    longitude > 180
  ) {
    errors[key] = `Enter a ${label} between -180 and 180`;
    return null;
  }

  return longitude;
}

export function isObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

export function isCalendarDate(value) {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export function dateInputValue(value) {
  if (!value) return '';

  if (typeof value === 'string') {
    if (DATE_ONLY_PATTERN.test(value)) return value;
    if (value.length >= 10 && DATE_ONLY_PATTERN.test(value.slice(0, 10))) {
      return value.slice(0, 10);
    }
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function parseKeywords(value) {
  if (Array.isArray(value)) {
    return value
      .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
      .filter(Boolean);
  }

  if (typeof value !== 'string') return [];

  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function difficultyLabel(difficulty) {
  return TOUR_DIFFICULTY_LABELS[difficulty] || difficulty || '—';
}

export function validateDestinationListQuery(input = {}) {
  const errors = {};
  const value = {};
  const name = normalizeText(firstQueryValue(input?.name));
  const sortBy =
    normalizeText(firstQueryValue(input?.sortBy)) || 'name:asc';
  const pagination = parsePagination({
    page: firstQueryValue(input?.page),
    limit: firstQueryValue(input?.limit),
  });

  if (name) value.name = name;

  if (!DESTINATION_SORT_PATTERN.test(sortBy)) {
    errors.sortBy = 'Choose a valid sort order';
  } else {
    value.sortBy = sortBy;
  }

  Object.assign(errors, pagination.errors);

  if (!pagination.errors.page) value.page = pagination.page;
  if (!pagination.errors.limit) value.limit = pagination.limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateAttractionListQuery(input = {}) {
  const errors = {};
  const value = {};
  const attractionName = normalizeText(
    firstQueryValue(input?.attractionName)
  );
  const category = normalizeText(firstQueryValue(input?.category));
  const destination = normalizeText(firstQueryValue(input?.destination));
  const sortBy =
    normalizeText(firstQueryValue(input?.sortBy)) || 'attractionName:asc';
  const pagination = parsePagination({
    page: firstQueryValue(input?.page),
    limit: firstQueryValue(input?.limit),
  });

  if (attractionName) value.attractionName = attractionName;
  if (category) value.category = category;

  if (destination) {
    if (isObjectId(destination)) {
      value.destination = destination;
    } else {
      errors.destination = 'Choose a valid destination';
    }
  }

  if (!ATTRACTION_SORT_PATTERN.test(sortBy)) {
    errors.sortBy = 'Choose a valid sort order';
  } else {
    value.sortBy = sortBy;
  }

  Object.assign(errors, pagination.errors);

  if (!pagination.errors.page) value.page = pagination.page;
  if (!pagination.errors.limit) value.limit = pagination.limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateTourListQuery(input = {}) {
  const errors = {};
  const value = {};
  const name = normalizeText(firstQueryValue(input?.name));
  const category = normalizeText(firstQueryValue(input?.category));
  const difficulty = normalizeText(firstQueryValue(input?.difficulty));
  const attraction = normalizeText(firstQueryValue(input?.attraction));
  const currency = normalizeText(firstQueryValue(input?.currency));
  const sortBy =
    normalizeText(firstQueryValue(input?.sortBy)) || 'name:asc';
  const pagination = parsePagination({
    page: firstQueryValue(input?.page),
    limit: firstQueryValue(input?.limit),
  });

  if (name) value.name = name;
  if (category) value.category = category;

  if (difficulty) {
    if (TOUR_DIFFICULTIES.includes(difficulty)) {
      value.difficulty = difficulty;
    } else {
      errors.difficulty = 'Choose a valid difficulty';
    }
  }

  if (attraction) {
    if (isObjectId(attraction)) {
      value.attraction = attraction;
    } else {
      errors.attraction = 'Choose a valid attraction';
    }
  }

  if (currency) {
    if (TOUR_CURRENCIES.includes(currency)) {
      value.currency = currency;
    } else {
      errors.currency = 'Choose a valid currency';
    }
  }

  if (!TOUR_SORT_PATTERN.test(sortBy)) {
    errors.sortBy = 'Choose a valid sort order';
  } else {
    value.sortBy = sortBy;
  }

  Object.assign(errors, pagination.errors);

  if (!pagination.errors.page) value.page = pagination.page;
  if (!pagination.errors.limit) value.limit = pagination.limit;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

function cannotClearErrors(original, values, fields) {
  const errors = {};

  if (!original) return errors;

  for (const field of fields) {
    const before = normalizeText(original[field]);
    const after = normalizeText(values[field]);

    if (before && !after) {
      errors[field] =
        'Enter a replacement value; the API cannot clear existing text.';
    }
  }

  return errors;
}

export function validateDestinationForm(input = {}, { original = null } = {}) {
  const errors = {};
  const name = normalizeText(input.name);
  const summary = normalizeText(input.summary);
  const description = normalizeText(input.description);

  if (!name) errors.name = 'Enter a destination name';
  if (!summary) errors.summary = 'Enter a summary';

  Object.assign(
    errors,
    cannotClearErrors(original, { description }, ['description'])
  );

  const latitude = validateLatitude(input.latitude, errors);
  const longitude = validateLongitude(input.longitude, errors);

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: {
      name,
      summary,
      description,
      keywords: parseKeywords(input.keywords),
      latitude,
      longitude,
    },
  };
}

export function validateAttractionForm(input = {}, { original = null } = {}) {
  const errors = {};
  const attractionName = normalizeText(input.attractionName);
  const destination = normalizeText(input.destination);

  if (!attractionName) {
    errors.attractionName = 'Enter an attraction name';
  }

  if (!destination || !isObjectId(destination)) {
    errors.destination = 'Choose a destination';
  }

  Object.assign(
    errors,
    cannotClearErrors(
      original,
      {
        altName: input.altName,
        category: input.category,
        summary: input.summary,
        description: input.description,
        openingHours: input.openingHours,
        slogan: input.slogan,
      },
      [
        'altName',
        'category',
        'summary',
        'description',
        'openingHours',
        'slogan',
      ]
    )
  );

  const latitude = validateLatitude(input.latitude, errors);
  const longitude = validateLongitude(input.longitude, errors);
  const rawSpots = Array.isArray(input.highlightSpots)
    ? input.highlightSpots
    : [];
  const highlightSpots = [];

  if (rawSpots.length > 5) {
    errors.highlightSpots = 'Add at most 5 highlight spots';
  } else {
    for (let index = 0; index < rawSpots.length; index += 1) {
      const spot = rawSpots[index] || {};
      const spotErrors = {};
      const spotLatitude = validateLatitude(
        spot.latitude,
        spotErrors,
        'latitude',
        `latitude for highlight spot ${index + 1}`
      );
      const spotLongitude = validateLongitude(
        spot.longitude,
        spotErrors,
        'longitude',
        `longitude for highlight spot ${index + 1}`
      );

      if (spotLatitude === null || spotLongitude === null) {
        errors.highlightSpots = Object.values(spotErrors)[0];
        break;
      }

      const name = normalizeText(spot.name);
      const description = normalizeText(spot.description);

      highlightSpots.push({
        type: 'Point',
        coordinates: [spotLongitude, spotLatitude],
        ...(name ? { name } : {}),
        ...(description ? { description } : {}),
      });
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: {
      attractionName,
      altName: normalizeText(input.altName),
      category: normalizeText(input.category),
      summary: normalizeText(input.summary),
      description: normalizeText(input.description),
      destination,
      openingHours: normalizeText(input.openingHours),
      slogan: normalizeText(input.slogan),
      isAccessibleForFree: Boolean(input.isAccessibleForFree),
      publicAccess: Boolean(input.publicAccess),
      latitude,
      longitude,
      highlightSpots,
    },
  };
}

export function validateTourForm(input = {}, { original = null } = {}) {
  const errors = {};
  const name = normalizeText(input.name);
  const description = normalizeText(input.description);
  const attraction = normalizeText(input.attraction);
  const difficulty = normalizeText(input.difficulty);
  const currency = normalizeText(input.currency);
  const duration = parseNumber(input.duration);
  const maxGroupSize = parseNumber(input.maxGroupSize);
  const price = parseNumber(input.price);
  const priceDiscountRaw =
    input.priceDiscount === undefined || input.priceDiscount === null
      ? ''
      : String(input.priceDiscount).trim();
  let priceDiscount = null;

  if (name.length < TOUR_NAME_MIN_LENGTH) {
    errors.name = `Name must be at least ${TOUR_NAME_MIN_LENGTH} characters`;
  } else if (name.length > TOUR_NAME_MAX_LENGTH) {
    errors.name = `Name must be ${TOUR_NAME_MAX_LENGTH} characters or fewer`;
  }

  if (!attraction || !isObjectId(attraction)) {
    errors.attraction = 'Choose an attraction';
  }

  if (!Number.isInteger(duration) || duration < 1) {
    errors.duration = 'Enter a whole number of days';
  }

  if (!Number.isInteger(maxGroupSize) || maxGroupSize < 1) {
    errors.maxGroupSize = 'Enter a group size of at least 1';
  }

  if (!TOUR_DIFFICULTIES.includes(difficulty)) {
    errors.difficulty = 'Choose a difficulty';
  }

  if (price === null || price < 0) {
    errors.price = 'Enter a price of 0 or more';
  }

  if (priceDiscountRaw !== '') {
    priceDiscount = parseNumber(priceDiscountRaw);

    if (priceDiscount === null || priceDiscount < 0) {
      errors.priceDiscount = 'Enter a discount of 0 or more';
    } else if (
      price !== null &&
      price >= 0 &&
      priceDiscount >= price
    ) {
      errors.priceDiscount = 'The discount must be below the regular price';
    }
  } else if (
    original &&
    original.priceDiscount !== undefined &&
    original.priceDiscount !== null &&
    Number(original.priceDiscount) > 0
  ) {
    errors.priceDiscount = 'Enter 0 to remove the existing discount.';
  }

  if (!TOUR_CURRENCIES.includes(currency)) {
    errors.currency = 'Choose a currency';
  }

  if (!description) {
    errors.description = 'Enter a description';
  }

  Object.assign(
    errors,
    cannotClearErrors(
      original,
      { category: input.category, summary: input.summary },
      ['category', 'summary']
    )
  );

  const rawStartDates = Array.isArray(input.startDates)
    ? input.startDates
    : [];
  const startDates = [];

  if (rawStartDates.length === 0) {
    errors.startDates = 'Add at least one departure date';
  } else {
    for (let index = 0; index < rawStartDates.length; index += 1) {
      const date = normalizeText(rawStartDates[index]);

      if (!isCalendarDate(date)) {
        errors.startDates = `Departure date ${index + 1} must be a valid date`;
        break;
      }

      startDates.push(date);
    }
  }

  const rawLocations = Array.isArray(input.locations)
    ? input.locations
    : [];
  const locations = [];

  if (rawLocations.length === 0) {
    errors.locations = 'Add at least one tour location';
  } else {
    for (let index = 0; index < rawLocations.length; index += 1) {
      const location = rawLocations[index] || {};
      const locationErrors = {};
      const latitude = validateLatitude(
        location.latitude,
        locationErrors,
        'latitude',
        `latitude for location ${index + 1}`
      );
      const longitude = validateLongitude(
        location.longitude,
        locationErrors,
        'longitude',
        `longitude for location ${index + 1}`
      );

      if (latitude === null || longitude === null) {
        errors.locations = Object.values(locationErrors)[0];
        break;
      }

      const dayRaw =
        location.day === undefined || location.day === null
          ? ''
          : String(location.day).trim();
      let day = null;

      if (dayRaw) {
        day = parseNumber(dayRaw);
        if (!Number.isInteger(day) || day < 1) {
          errors.locations = `Location ${index + 1} day must be a whole number of 1 or more`;
          break;
        }
      }

      const address = normalizeText(location.address);
      const locationDescription = normalizeText(location.description);

      locations.push({
        type: 'Point',
        coordinates: [longitude, latitude],
        ...(address ? { address } : {}),
        ...(locationDescription ? { description: locationDescription } : {}),
        ...(day !== null ? { day } : {}),
      });
    }
  }

  const rawGuides = Array.isArray(input.guides) ? input.guides : [];
  const guides = [...new Set(rawGuides.map((id) => normalizeText(id)))];

  if (guides.length === 0) {
    errors.guides = 'Choose at least one guide';
  } else if (guides.some((id) => !isObjectId(id))) {
    errors.guides = 'Choose valid guides';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: {
      name,
      category: normalizeText(input.category),
      duration,
      maxGroupSize,
      difficulty,
      price,
      priceDiscount,
      currency,
      summary: normalizeText(input.summary),
      description,
      startDates,
      locations,
      guides,
      attraction,
    },
  };
}

export function imageFilesError(files, { maxCount, label = 'image' } = {}) {
  const list = Array.isArray(files) ? files.filter(Boolean) : [];

  if (maxCount && list.length > maxCount) {
    return `Choose up to ${maxCount} ${label}${maxCount === 1 ? '' : 's'}`;
  }

  for (const file of list) {
    if (!file?.type || !CONTENT_IMAGE_TYPES.includes(file.type)) {
      return 'Choose JPEG, PNG, GIF or WebP image files';
    }
  }

  return '';
}

export function totalFilesBytes(files) {
  return (Array.isArray(files) ? files : []).reduce(
    (total, file) =>
      total + (file && typeof file.size === 'number' ? file.size : 0),
    0
  );
}

export function validateContentDeleteReason(input) {
  const reason = normalizeText(input);

  if (reason.length > CONTENT_REASON_MAX_LENGTH) {
    return {
      valid: false,
      message: `Reason must be ${CONTENT_REASON_MAX_LENGTH} characters or fewer`,
      value: '',
    };
  }

  return { valid: true, message: '', value: reason };
}

export function relationId(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value.id || value._id || '';
}

export function relationName(value) {
  if (!value || typeof value !== 'object') return '';
  return value.name || value.attractionName || value.username || '';
}

export function formatCoordinates(location) {
  const coordinates = location?.coordinates;

  if (!Array.isArray(coordinates) || coordinates.length < 2) return '';

  const longitude = Number(coordinates[0]);
  const latitude = Number(coordinates[1]);

  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return '';
  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

export function imageUrl(field) {
  if (!field) return '';
  if (typeof field === 'string') return field;
  return field.url || '';
}

export function galleryUrls(images) {
  if (!Array.isArray(images)) return [];
  return images.map((image) => imageUrl(image)).filter(Boolean);
}
