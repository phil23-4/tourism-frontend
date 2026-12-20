// Server-side media library operations for the admin BFF routes.
//
// The API mounts media at /v1/admin/media (admin.route.js) and wraps every
// response in `{ status: 'success', ... }`:
//   list    -> { assets: { results, page, limit, totalPages, totalResults } }
//   detail  -> { asset } (asset.references is the reference list)
//   upload  -> { asset }            (201)
//   update  -> { asset }
//   attach  -> { asset, reference }
//   detach  -> { asset }
//   delete  -> { asset }
//   cleanup -> { cleanup: { dryRun, graceHours, scanned, candidates,
//                           deletedCount, failures } }
// The *_server* functions below unwrap those envelopes and reject unexpected
// shapes with AdminBffError(502) so the UI never renders half a response.

import { randomUUID } from 'node:crypto';
import { AdminBffError, callAdminApi } from './admin-bff.js';
import { readMultipartFormData } from './multipart.js';
import {
  MEDIA_IMAGE_TYPES,
  MEDIA_UPLOAD_MAX_BYTES,
  isMediaObjectId,
  validateMediaAttachInput,
  validateMediaCleanupInput,
  validateMediaListQuery,
  validateMediaUpdateInput,
  validateMediaUploadInput,
} from './media.js';

const MEDIA_API = '/v1/admin/media';
// Leaves headroom for the multipart boundaries and the small text fields.
const MEDIA_UPLOAD_OVERHEAD_BYTES = 256 * 1024;

const UNEXPECTED = Object.freeze({
  list: 'The API returned an unexpected media list response.',
  asset: 'The API returned an unexpected media asset response.',
  attach: 'The API returned an unexpected media attach response.',
  cleanup: 'The API returned an unexpected media cleanup response.',
});

function firstError(errors) {
  return Object.values(errors || {})[0] || 'Check the request and try again.';
}

function validationError(errors) {
  return new AdminBffError(firstError(errors), 400, 'VALIDATION_ERROR', errors);
}

function assertMediaAssetId(assetId) {
  if (!isMediaObjectId(assetId)) {
    throw new AdminBffError('Invalid media asset id', 400);
  }

  return assetId;
}

function assertMediaReferenceId(referenceId) {
  if (!isMediaObjectId(referenceId)) {
    throw new AdminBffError('Invalid media reference id', 400);
  }

  return referenceId;
}

// Converts Mongoose `_id` fields (including populated createdBy users) to `id`
// and strips `__v`, the same shape the API's toJSON plugin produces.
export function normalizeMediaIds(value) {
  if (Array.isArray(value)) return value.map(normalizeMediaIds);
  if (!value || typeof value !== 'object') return value;
  if (value instanceof Date) return value;

  const result = {};

  for (const [key, child] of Object.entries(value)) {
    if (key === '__v') continue;

    if (key === '_id') {
      if (result.id === undefined) result.id = String(child);
      continue;
    }

    result[key] = normalizeMediaIds(child);
  }

  return result;
}

function assetFromData(data, { references = false } = {}) {
  const raw = data?.asset;

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new AdminBffError(UNEXPECTED.asset, 502);
  }

  const asset = normalizeMediaIds(raw);

  if (!asset.id) {
    throw new AdminBffError(UNEXPECTED.asset, 502);
  }

  if (references) {
    asset.references = Array.isArray(asset.references)
      ? asset.references
      : [];
  }

  return asset;
}

function pageFromData(data, fallback) {
  const pageData = data?.assets;

  if (!pageData || !Array.isArray(pageData.results)) {
    throw new AdminBffError(UNEXPECTED.list, 502);
  }

  const assets = pageData.results.map((raw) => {
    if (!raw || typeof raw !== 'object') {
      throw new AdminBffError(UNEXPECTED.list, 502);
    }

    const asset = normalizeMediaIds(raw);
    if (!asset.id) throw new AdminBffError(UNEXPECTED.list, 502);
    return asset;
  });

  return {
    assets,
    page: Number(pageData.page) || fallback.page,
    limit: Number(pageData.limit) || fallback.limit,
    totalPages: Math.max(0, Number(pageData.totalPages) || 0),
    totalResults: Math.max(0, Number(pageData.totalResults) || 0),
  };
}

function cleanupFromData(data) {
  const cleanup = data?.cleanup;

  if (
    !cleanup ||
    typeof cleanup !== 'object' ||
    Array.isArray(cleanup) ||
    !Array.isArray(cleanup.candidates) ||
    !Array.isArray(cleanup.failures)
  ) {
    throw new AdminBffError(UNEXPECTED.cleanup, 502);
  }

  const normalized = normalizeMediaIds(cleanup);

  return {
    dryRun: normalized.dryRun === true,
    graceHours: Math.max(0, Number(normalized.graceHours) || 0),
    scanned: Math.max(0, Number(normalized.scanned) || 0),
    candidates: normalized.candidates,
    deletedCount: Math.max(0, Number(normalized.deletedCount) || 0),
    failures: normalized.failures,
  };
}

function isFileLike(value) {
  return (
    value &&
    typeof value === 'object' &&
    typeof value.name === 'string' &&
    typeof value.arrayBuffer === 'function'
  );
}

function buildMediaListPath(value) {
  const params = new URLSearchParams({
    page: String(value.page),
    limit: String(value.limit),
  });

  if (value.folder) params.set('folder', value.folder);
  if (value.tag) params.set('tag', value.tag);
  if (value.status) params.set('status', value.status);
  if (value.search) params.set('search', value.search);

  return `${MEDIA_API}?${params.toString()}`;
}

export async function listAdminMediaAssets(session, input = {}) {
  const validation = validateMediaListQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const { page, limit } = validation.value;
  const data = await callAdminApi(session, buildMediaListPath(validation.value));

  return pageFromData(data, { page, limit });
}

export async function getAdminMediaAsset(session, assetId) {
  assertMediaAssetId(assetId);
  const data = await callAdminApi(session, `${MEDIA_API}/${assetId}`);

  return assetFromData(data, { references: true });
}

function readUploadField(source, field) {
  const present =
    typeof source.has === 'function' ? source.has(field) : true;

  if (!present) return undefined;

  const value = source.get(field);

  if (isFileLike(value)) {
    throw new AdminBffError(`Choose text for ${field}`, 400);
  }

  return typeof value === 'string' ? value : undefined;
}

// Builds the small, whitelisted FormData forwarded to POST /v1/admin/media.
// Only `file`, `altText` and `tags` (as the JSON array the API's
// parseJsonFields middleware expects) are ever passed on.
export function buildMediaUploadFormData(source) {
  if (!source || typeof source.get !== 'function') {
    throw new AdminBffError('Could not read the uploaded file', 400);
  }

  const files =
    typeof source.getAll === 'function'
      ? source.getAll('file').filter(isFileLike)
      : [source.get('file')].filter(isFileLike);

  if (files.length === 0) {
    throw new AdminBffError('Choose an image file to upload', 400, 'VALIDATION_ERROR', {
      file: 'Image file is required',
    });
  }

  if (files.length > 1) {
    throw new AdminBffError('Upload one image at a time', 400, 'VALIDATION_ERROR', {
      file: 'Upload one image at a time',
    });
  }

  const file = files[0];

  if (!MEDIA_IMAGE_TYPES.includes(file.type)) {
    throw new AdminBffError(
      'Choose a JPEG, PNG, GIF or WebP image',
      415,
      'MEDIA_FILE_TYPE',
      { file: 'Unsupported image type' }
    );
  }

  const size = Number(file.size);

  if (Number.isFinite(size) && size > MEDIA_UPLOAD_MAX_BYTES) {
    throw new AdminBffError('Choose an image no larger than 4 MB', 413, 'MEDIA_FILE_TOO_LARGE', {
      file: 'Image is too large',
    });
  }

  const validation = validateMediaUploadInput({
    altText: readUploadField(source, 'altText'),
    tags: readUploadField(source, 'tags'),
  });

  if (!validation.valid) throw validationError(validation.errors);

  const target = new FormData();
  target.append('file', file, file.name || 'image');

  if (validation.value.altText !== null) {
    target.append('altText', validation.value.altText);
  }

  target.append('tags', JSON.stringify(validation.value.tags));

  return target;
}

export async function readMediaUploadMultipart(req) {
  const source = await readMultipartFormData(req, {
    maxBytes: MEDIA_UPLOAD_MAX_BYTES + MEDIA_UPLOAD_OVERHEAD_BYTES,
  });

  return buildMediaUploadFormData(source);
}

export async function uploadAdminMediaAsset(session, formData) {
  const data = await callAdminApi(session, MEDIA_API, {
    method: 'POST',
    body: formData,
  });

  return assetFromData(data);
}

export async function updateAdminMediaAsset(session, assetId, input = {}) {
  assertMediaAssetId(assetId);

  const validation = validateMediaUpdateInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, `${MEDIA_API}/${assetId}`, {
    method: 'PATCH',
    body: validation.value,
    headers: { 'Idempotency-Key': randomUUID() },
  });

  return assetFromData(data, { references: true });
}

export async function attachAdminMediaAsset(session, assetId, input = {}) {
  assertMediaAssetId(assetId);

  const validation = validateMediaAttachInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, `${MEDIA_API}/${assetId}/attach`, {
    method: 'POST',
    body: validation.value,
    headers: { 'Idempotency-Key': randomUUID() },
  });

  const asset = assetFromData(data);
  const reference =
    data?.reference && typeof data.reference === 'object'
      ? normalizeMediaIds(data.reference)
      : null;

  if (!reference || !reference.id) {
    throw new AdminBffError(UNEXPECTED.attach, 502);
  }

  return { asset, reference };
}

export async function detachAdminMediaReference(
  session,
  assetId,
  referenceId
) {
  assertMediaAssetId(assetId);
  assertMediaReferenceId(referenceId);

  const data = await callAdminApi(
    session,
    `${MEDIA_API}/${assetId}/references/${referenceId}`,
    {
      method: 'DELETE',
      headers: { 'Idempotency-Key': randomUUID() },
    }
  );

  return assetFromData(data, { references: true });
}

export async function deleteAdminMediaAsset(session, assetId) {
  assertMediaAssetId(assetId);

  const data = await callAdminApi(session, `${MEDIA_API}/${assetId}`, {
    method: 'DELETE',
    headers: { 'Idempotency-Key': randomUUID() },
  });

  return assetFromData(data);
}

export async function cleanupAdminMediaOrphans(session, input = {}) {
  const validation = validateMediaCleanupInput(input);

  if (!validation.valid) throw validationError(validation.errors);

  const data = await callAdminApi(session, `${MEDIA_API}/cleanup`, {
    method: 'POST',
    body: { dryRun: validation.value.dryRun },
    headers: { 'Idempotency-Key': randomUUID() },
  });

  return cleanupFromData(data);
}
