// Media library helpers shared by the admin BFF and browser UI.
//
// The API's /v1/admin/media routes own persistence, the image upload,
// reference integrity and orphan cleanup. These helpers mirror the API's
// validation rules (see media.validation.js and RESOURCE_CONFIG in
// media.service.js) so the admin UI and BFF reject bad input early with useful
// messages.

export const MEDIA_PAGE_SIZE = 12;
export const MEDIA_MAX_PAGE_SIZE = 100;

// The API accepts images up to 5 MB. Vercel caps a serverless request body at
// roughly 4.5 MB, so keep the BFF multipart budget below that (same approach
// as the content forms).
export const MEDIA_UPLOAD_MAX_BYTES = 4 * 1024 * 1024;

export const MEDIA_IMAGE_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
]);

export const MEDIA_IMAGE_TYPE_LABEL = 'JPEG, PNG, GIF or WebP';

export const MEDIA_STATUSES = Object.freeze([
  'active',
  'orphaned',
  'deleted',
]);

export const MEDIA_STATUS_LABELS = Object.freeze({
  active: 'Active',
  orphaned: 'Orphaned',
  deleted: 'Deleted',
});

export const MEDIA_STATUS_TONES = Object.freeze({
  active: 'positive',
  orphaned: 'warning',
  deleted: 'neutral',
});

export const MEDIA_RESOURCE_TYPES = Object.freeze([
  'tour',
  'attraction',
  'destination',
  'profile',
]);

export const MEDIA_RESOURCE_LABELS = Object.freeze({
  tour: 'Tour',
  attraction: 'Attraction',
  destination: 'Destination',
  profile: 'Profile',
});

// Mirrors RESOURCE_CONFIG in the API media service: only these attachment
// fields exist for each resource type.
export const MEDIA_RESOURCE_FIELDS = Object.freeze({
  tour: Object.freeze(['mainImage', 'images']),
  attraction: Object.freeze(['mainImage', 'images']),
  destination: Object.freeze(['cover']),
  profile: Object.freeze(['photo']),
});

export const MEDIA_FIELD_LABELS = Object.freeze({
  mainImage: 'Main image',
  images: 'Gallery images',
  cover: 'Cover image',
  photo: 'Profile photo',
});

export const MEDIA_FIELD_TYPES = Object.freeze({
  mainImage: 'single',
  images: 'array',
  cover: 'single',
  photo: 'single',
});

export const MEDIA_ALT_TEXT_MAX_LENGTH = 500;
export const MEDIA_TAG_MAX_COUNT = 50;
export const MEDIA_TAG_MAX_LENGTH = 50;
export const MEDIA_SEARCH_MAX_LENGTH = 200;
export const MEDIA_FOLDER_MAX_LENGTH = 200;

export const EMPTY_MEDIA_FILTERS = Object.freeze({
  search: '',
  folder: '',
  tag: '',
  status: '',
});

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function isMediaObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

export function validateMediaListQuery(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const value = {};
  const folder = normalizeText(firstQueryValue(source.folder));
  const tag = normalizeText(firstQueryValue(source.tag));
  const status = normalizeText(firstQueryValue(source.status));
  const search = normalizeText(firstQueryValue(source.search));
  const rawPage = firstQueryValue(source.page);
  const rawLimit = firstQueryValue(source.limit);
  const page =
    rawPage === undefined || rawPage === null || rawPage === ''
      ? 1
      : Number(rawPage);
  const limit =
    rawLimit === undefined || rawLimit === null || rawLimit === ''
      ? MEDIA_PAGE_SIZE
      : Number(rawLimit);

  if (folder.length > MEDIA_FOLDER_MAX_LENGTH) {
    errors.folder = `Folder must be ${MEDIA_FOLDER_MAX_LENGTH} characters or fewer`;
  } else if (folder) {
    value.folder = folder;
  }

  if (tag.length > MEDIA_TAG_MAX_LENGTH) {
    errors.tag = `Tag must be ${MEDIA_TAG_MAX_LENGTH} characters or fewer`;
  } else if (tag) {
    value.tag = tag;
  }

  if (status) {
    if (MEDIA_STATUSES.includes(status)) {
      value.status = status;
    } else {
      errors.status = 'Choose a valid status';
    }
  }

  if (search.length > MEDIA_SEARCH_MAX_LENGTH) {
    errors.search = `Search must be ${MEDIA_SEARCH_MAX_LENGTH} characters or fewer`;
  } else if (search) {
    value.search = search;
  }

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'Choose a valid page';
  } else {
    value.page = page;
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > MEDIA_MAX_PAGE_SIZE) {
    errors.limit = `Choose between 1 and ${MEDIA_MAX_PAGE_SIZE} items per page`;
  } else {
    value.limit = limit;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function normalizeMediaAltText(value) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') return null;

  const text = value.trim();
  return text || null;
}

export function validateMediaAltText(value) {
  if (value === undefined || value === null) {
    return { valid: true, errors: {}, value: null };
  }

  if (typeof value !== 'string') {
    return {
      valid: false,
      errors: { altText: 'Alt text must be text' },
      value: null,
    };
  }

  const text = value.trim();

  if (text.length > MEDIA_ALT_TEXT_MAX_LENGTH) {
    return {
      valid: false,
      errors: {
        altText: `Alt text must be ${MEDIA_ALT_TEXT_MAX_LENGTH} characters or fewer`,
      },
      value: null,
    };
  }

  return { valid: true, errors: {}, value: text || null };
}

// Turns an array or a comma-separated (or JSON array) form value into unique,
// trimmed, non-empty tags. Matches the API's normalizeTags().
export function normalizeMediaTags(value) {
  if (!Array.isArray(value)) return [];

  const seen = new Set();
  const tags = [];

  for (const entry of value) {
    if (typeof entry !== 'string') continue;

    const tag = entry.trim();
    if (!tag || seen.has(tag)) continue;

    seen.add(tag);
    tags.push(tag);
  }

  return tags;
}

export function parseMediaTags(value) {
  if (Array.isArray(value)) return normalizeMediaTags(value);
  if (typeof value !== 'string') return [];

  const text = value.trim();
  if (!text) return [];

  if (text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) return normalizeMediaTags(parsed);
    } catch (error) {
      // Not JSON — fall through and treat the value as comma-separated text.
    }
  }

  return normalizeMediaTags(text.split(','));
}

export function validateMediaTags(value) {
  if (value === undefined || value === null) {
    return { valid: true, errors: {}, value: [] };
  }

  if (typeof value !== 'string' && !Array.isArray(value)) {
    return {
      valid: false,
      errors: { tags: 'Tags must be a list of text values' },
      value: [],
    };
  }

  if (Array.isArray(value) && value.some((entry) => typeof entry !== 'string')) {
    return {
      valid: false,
      errors: { tags: 'Tags must be text values' },
      value: [],
    };
  }

  const tags = parseMediaTags(value);
  const errors = {};

  if (tags.length > MEDIA_TAG_MAX_COUNT) {
    errors.tags = `Use up to ${MEDIA_TAG_MAX_COUNT} tags`;
  } else if (tags.some((tag) => tag.length > MEDIA_TAG_MAX_LENGTH)) {
    errors.tags = `Each tag must be ${MEDIA_TAG_MAX_LENGTH} characters or fewer`;
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, value: tags };
  }

  return { valid: true, errors: {}, value: tags };
}

export function validateMediaUploadInput(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const value = { altText: null, tags: [] };
  const altText = validateMediaAltText(source.altText);
  const tags = validateMediaTags(source.tags);

  if (!altText.valid) Object.assign(errors, altText.errors);
  else value.altText = altText.value;

  if (!tags.valid) Object.assign(errors, tags.errors);
  else value.tags = tags.value;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateMediaUpdateInput(input = {}) {
  const source =
    input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const errors = {};
  const value = {};
  const hasAltText = Object.prototype.hasOwnProperty.call(source, 'altText');
  const hasTags = Object.prototype.hasOwnProperty.call(source, 'tags');

  if (!hasAltText && !hasTags) {
    errors.form = 'Provide alt text or tags to update';
  }

  if (hasAltText) {
    const altText = validateMediaAltText(source.altText);
    if (!altText.valid) Object.assign(errors, altText.errors);
    else value.altText = altText.value;
  }

  if (hasTags) {
    const tags = validateMediaTags(source.tags);
    if (!tags.valid) Object.assign(errors, tags.errors);
    else value.tags = tags.value;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function validateMediaAttachInput(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const value = {};
  const resourceType = normalizeText(source.resourceType);
  const resourceId = normalizeText(source.resourceId);
  const field = normalizeText(source.field);

  if (!MEDIA_RESOURCE_TYPES.includes(resourceType)) {
    errors.resourceType = 'Choose a tour, attraction, destination or profile';
  }

  if (!isMediaObjectId(resourceId)) {
    errors.resourceId = 'Enter a valid 24-character record id';
  }

  if (MEDIA_RESOURCE_TYPES.includes(resourceType)) {
    const fields = MEDIA_RESOURCE_FIELDS[resourceType];

    if (!fields.includes(field)) {
      errors.field = `Choose ${fields.map(mediaFieldLabel).join(' or ')} for a ${MEDIA_RESOURCE_LABELS[resourceType].toLowerCase()}`;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, value: {} };
  }

  value.resourceType = resourceType;
  value.resourceId = resourceId;
  value.field = field;

  return { valid: true, errors: {}, value };
}

export function validateMediaCleanupInput(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const dryRun =
    source.dryRun === undefined || source.dryRun === null
      ? true
      : source.dryRun;

  if (typeof dryRun !== 'boolean') {
    return {
      valid: false,
      errors: { dryRun: 'Choose whether to preview or delete orphans' },
      value: { dryRun: true },
    };
  }

  return { valid: true, errors: {}, value: { dryRun } };
}

export function mediaResourceFields(resourceType) {
  return [...(MEDIA_RESOURCE_FIELDS[resourceType] || [])];
}

export function mediaStatusLabel(status) {
  return MEDIA_STATUS_LABELS[status] || status || 'Unknown';
}

export function mediaStatusTone(status) {
  return MEDIA_STATUS_TONES[status] || 'neutral';
}

export function mediaResourceTypeLabel(resourceType) {
  return MEDIA_RESOURCE_LABELS[resourceType] || resourceType || 'Record';
}

export function mediaFieldLabel(field) {
  return MEDIA_FIELD_LABELS[field] || field || 'Field';
}

export function mediaAssetDisplayName(asset) {
  return (
    asset?.originalName ||
    asset?.altText ||
    asset?.publicId ||
    'Untitled asset'
  );
}

export function mediaAssetImageAlt(asset) {
  return asset?.altText || asset?.originalName || 'Media asset';
}

export function mediaCreatorLabel(createdBy) {
  if (!createdBy) return 'Unknown';
  if (typeof createdBy === 'string') return createdBy;

  return (
    createdBy.username ||
    createdBy.email ||
    createdBy.name ||
    (createdBy.id ? String(createdBy.id) : '') ||
    'Unknown'
  );
}

export function mediaReferenceHref(reference) {
  if (!reference?.resourceId) return '';

  const id = encodeURIComponent(String(reference.resourceId));

  if (reference.resourceType === 'tour') return `/content/tours/${id}`;
  if (reference.resourceType === 'attraction') {
    return `/content/attractions/${id}`;
  }
  if (reference.resourceType === 'destination') {
    return `/content/destinations/${id}`;
  }
  // Profiles are keyed by their own document id, not a user id, and the admin
  // panel has no profile detail screen to link to.
  return '';
}

export function formatMediaBytes(bytes) {
  if (bytes === undefined || bytes === null || bytes === '') return '';

  const number = Number(bytes);
  if (!Number.isFinite(number) || number < 0) return '';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = number;
  let unit = 0;

  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }

  const rounded =
    unit === 0
      ? String(Math.round(size))
      : new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(
          size
        );

  return `${rounded} ${units[unit]}`;
}

export function formatMediaDimensions(width, height) {
  const w = Number(width);
  const h = Number(height);

  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    return '';
  }

  return `${Math.round(w)} × ${Math.round(h)}`;
}

export function formatMediaDateTime(value) {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return DATE_TIME_FORMAT.format(date);
}
