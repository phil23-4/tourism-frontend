// Server-side content operations for the admin BFF routes.

import { AdminBffError, callAdminApi } from './admin-bff.js';
import { readMultipartFormData } from './multipart.js';
import {
  CONTENT_IMAGE_TYPES,
  CONTENT_UPLOAD_MAX_BYTES,
  isObjectId,
  validateAttractionListQuery,
  validateContentDeleteReason,
  validateDestinationListQuery,
  validateTourListQuery,
} from './content.js';

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function isFileLike(value) {
  return (
    value &&
    typeof value === 'object' &&
    typeof value.name === 'string' &&
    typeof value.arrayBuffer === 'function'
  );
}

export const DESTINATION_FORM_SPEC = Object.freeze({
  textFields: ['name', 'summary', 'description'],
  jsonFields: ['keywords', 'location'],
  fileFields: { cover: 1 },
});

export const ATTRACTION_FORM_SPEC = Object.freeze({
  textFields: [
    'attractionName',
    'altName',
    'category',
    'summary',
    'description',
    'destination',
    'openingHours',
    'isAccessibleForFree',
    'publicAccess',
    'slogan',
  ],
  jsonFields: ['location', 'highlightSpots'],
  fileFields: { mainImage: 1, images: 3, highlightImages: 5 },
});

export const TOUR_FORM_SPEC = Object.freeze({
  textFields: [
    'name',
    'category',
    'duration',
    'maxGroupSize',
    'difficulty',
    'price',
    'priceDiscount',
    'currency',
    'summary',
    'description',
    'attraction',
  ],
  jsonFields: ['startDates', 'locations', 'guides', 'location'],
  fileFields: { mainImage: 1, images: 3 },
});

export function buildAllowedFormData(source, spec) {
  const target = new FormData();

  for (const field of spec.textFields || []) {
    if (!source.has(field)) continue;

    const value = source.get(field);

    if (isFileLike(value)) {
      throw new AdminBffError(`${field} must be text`, 400);
    }

    const text = typeof value === 'string' ? value.trim() : '';
    if (text) target.append(field, text);
  }

  for (const field of spec.jsonFields || []) {
    if (!source.has(field)) continue;

    const value = source.get(field);

    if (isFileLike(value)) {
      throw new AdminBffError(`${field} must be JSON text`, 400);
    }

    const text = typeof value === 'string' ? value.trim() : '';
    if (!text) continue;

    let parsed;

    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new AdminBffError(
        `${field} must be valid JSON`,
        400,
        'VALIDATION_ERROR',
        { [field]: 'Must be valid JSON' }
      );
    }

    if (parsed !== undefined && parsed !== null) {
      target.append(field, JSON.stringify(parsed));
    }
  }

  for (const [field, maxCount] of Object.entries(spec.fileFields || {})) {
    if (!source.has(field)) continue;

    const files = source.getAll(field).filter(isFileLike);

    if (files.length === 0) continue;

    if (files.length > maxCount) {
      throw new AdminBffError(
        `Choose up to ${maxCount} file${maxCount === 1 ? '' : 's'} for ${field}`,
        400
      );
    }

    for (const file of files) {
      if (!CONTENT_IMAGE_TYPES.includes(file.type)) {
        throw new AdminBffError(
          'Choose JPEG, PNG, GIF or WebP image files',
          400
        );
      }

      target.append(field, file, file.name || `${field}.jpg`);
    }
  }

  return target;
}

export async function readContentMultipart(req, spec) {
  const source = await readMultipartFormData(req, {
    maxBytes: CONTENT_UPLOAD_MAX_BYTES,
  });
  return buildAllowedFormData(source, spec);
}

function entityFromData(data, keys) {
  let entity = null;

  for (const key of keys) {
    if (data?.[key] && typeof data[key] === 'object') {
      entity = data[key];
      break;
    }
  }

  if (!entity && data && typeof data === 'object') {
    entity = data;
  }

  if (
    !entity ||
    typeof entity !== 'object' ||
    !(entity.id || entity._id)
  ) {
    throw new AdminBffError(
      'The API returned an unexpected content response.',
      502
    );
  }

  return entity;
}

function paginationFromData(pageData, fallback) {
  if (!pageData || !Array.isArray(pageData.results)) {
    throw new AdminBffError(
      'The API returned an unexpected content list response.',
      502
    );
  }

  return {
    page: Number(pageData.page) || fallback.page,
    limit: Number(pageData.limit) || fallback.limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

function contentDeleteReason(reason) {
  const validation = validateContentDeleteReason(reason);

  if (!validation.valid) {
    throw new AdminBffError(validation.message, 400);
  }

  return validation.value || 'Deleted by an administrator';
}

export async function listAdminDestinations(session, input = {}) {
  const validation = validateDestinationListQuery(input);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const { name, sortBy, page, limit } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
  });

  if (name) params.set('name', name);

  const data = await callAdminApi(
    session,
    `/v1/destinations?${params.toString()}`
  );
  const pageData = data?.destinations;
  const pagination = paginationFromData(pageData, { page, limit });

  return { destinations: pageData.results, ...pagination };
}

export async function getAdminDestination(session, destinationId) {
  if (!isObjectId(destinationId)) {
    throw new AdminBffError('Invalid destination id', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/destinations/${destinationId}`
  );
  return entityFromData(data, ['destination']);
}

export async function createAdminDestination(session, formData) {
  const data = await callAdminApi(session, '/v1/destinations', {
    method: 'POST',
    body: formData,
  });
  return entityFromData(data, ['destination']);
}

export async function updateAdminDestination(
  session,
  destinationId,
  formData
) {
  if (!isObjectId(destinationId)) {
    throw new AdminBffError('Invalid destination id', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/destinations/${destinationId}`,
    { method: 'PATCH', body: formData }
  );
  return entityFromData(data, ['destination']);
}

export async function deleteAdminDestination(
  session,
  destinationId,
  reason
) {
  if (!isObjectId(destinationId)) {
    throw new AdminBffError('Invalid destination id', 400);
  }

  const safeReason = contentDeleteReason(reason);
  await callAdminApi(
    session,
    `/v1/destinations/${destinationId}?reason=${encodeURIComponent(safeReason)}`,
    { method: 'DELETE' }
  );
  return { message: 'The destination has been deleted.' };
}

export async function listAdminAttractions(session, input = {}) {
  const validation = validateAttractionListQuery(input);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const { attractionName, category, destination, sortBy, page, limit } =
    validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
  });

  if (attractionName) params.set('attractionName', attractionName);
  if (category) params.set('category', category);
  if (destination) params.set('destination', destination);

  const data = await callAdminApi(
    session,
    `/v1/attractions?${params.toString()}`
  );
  const pageData = data?.attractions;
  const pagination = paginationFromData(pageData, { page, limit });

  return { attractions: pageData.results, ...pagination };
}

export async function getAdminAttraction(session, attractionId) {
  if (!isObjectId(attractionId)) {
    throw new AdminBffError('Invalid attraction id', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/attractions/${attractionId}`
  );
  return entityFromData(data, ['attraction']);
}

export async function createAdminAttraction(session, formData) {
  const data = await callAdminApi(session, '/v1/attractions', {
    method: 'POST',
    body: formData,
  });
  return entityFromData(data, ['attraction']);
}

export async function updateAdminAttraction(
  session,
  attractionId,
  formData
) {
  if (!isObjectId(attractionId)) {
    throw new AdminBffError('Invalid attraction id', 400);
  }

  const data = await callAdminApi(
    session,
    `/v1/attractions/${attractionId}`,
    { method: 'PATCH', body: formData }
  );
  return entityFromData(data, ['attraction', 'data']);
}

export async function deleteAdminAttraction(session, attractionId, reason) {
  if (!isObjectId(attractionId)) {
    throw new AdminBffError('Invalid attraction id', 400);
  }

  const safeReason = contentDeleteReason(reason);
  await callAdminApi(
    session,
    `/v1/attractions/${attractionId}?reason=${encodeURIComponent(safeReason)}`,
    { method: 'DELETE' }
  );
  return { message: 'The attraction has been deleted.' };
}

export async function listAdminTours(session, input = {}) {
  const validation = validateTourListQuery(input);

  if (!validation.valid) {
    throw validationError(validation.errors);
  }

  const {
    name,
    category,
    difficulty,
    attraction,
    currency,
    sortBy,
    page,
    limit,
  } = validation.value;
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
  });

  if (name) params.set('name', name);
  if (category) params.set('category', category);
  if (difficulty) params.set('difficulty', difficulty);
  if (attraction) params.set('attraction', attraction);
  if (currency) params.set('currency', currency);

  const data = await callAdminApi(
    session,
    `/v1/tours?${params.toString()}`
  );
  const pageData = data?.tour;
  const pagination = paginationFromData(pageData, { page, limit });

  return { tours: pageData.results, ...pagination };
}

export async function getAdminTour(session, tourId) {
  if (!isObjectId(tourId)) {
    throw new AdminBffError('Invalid tour id', 400);
  }

  const data = await callAdminApi(session, `/v1/tours/${tourId}`);
  return entityFromData(data, ['tour']);
}

export async function createAdminTour(session, formData) {
  const data = await callAdminApi(session, '/v1/tours', {
    method: 'POST',
    body: formData,
  });
  return entityFromData(data, ['tour']);
}

export async function updateAdminTour(session, tourId, formData) {
  if (!isObjectId(tourId)) {
    throw new AdminBffError('Invalid tour id', 400);
  }

  const data = await callAdminApi(session, `/v1/tours/${tourId}`, {
    method: 'PATCH',
    body: formData,
  });
  return entityFromData(data, ['tour', 'data']);
}

export async function deleteAdminTour(session, tourId, reason) {
  if (!isObjectId(tourId)) {
    throw new AdminBffError('Invalid tour id', 400);
  }

  const safeReason = contentDeleteReason(reason);
  await callAdminApi(
    session,
    `/v1/tours/${tourId}?reason=${encodeURIComponent(safeReason)}`,
    { method: 'DELETE' }
  );
  return { message: 'The tour has been deleted.' };
}
