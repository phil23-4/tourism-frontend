// Client-side helpers for the content-form media-library picker.
//
// Content validation strips embedded image JSON fields, so library assets are
// selected in the content form and attached through the media API only after
// the tour or attraction has a persisted id.

const ATTACHABLE_RESOURCE_TYPES = Object.freeze(['tour', 'attraction']);
const ATTACHABLE_FIELDS = Object.freeze(['mainImage', 'images']);
const ID_PATTERN = /^[a-f\d]{24}$/i;

export function contentAssetId(asset) {
  if (!asset) return '';
  const raw =
    typeof asset === 'string'
      ? asset
      : asset.id || asset._id || asset.assetId || '';
  return String(raw || '').trim();
}

export function isContentLibraryResourceType(value) {
  return ATTACHABLE_RESOURCE_TYPES.includes(value);
}

export function buildContentAttachRequests({
  resourceType,
  resourceId,
  mainImageAssets = [],
  galleryAssets = [],
} = {}) {
  if (
    !isContentLibraryResourceType(resourceType) ||
    typeof resourceId !== 'string' ||
    !ID_PATTERN.test(resourceId)
  ) {
    return [];
  }

  const requests = [];
  const seen = new Set();

  for (const [field, assets] of [
    ['mainImage', Array.isArray(mainImageAssets) ? mainImageAssets.slice(0, 1) : []],
    ['images', Array.isArray(galleryAssets) ? galleryAssets : []],
  ]) {
    for (const asset of assets) {
      const assetId = contentAssetId(asset);
      if (!ID_PATTERN.test(assetId)) continue;
      const key = `${field}:${assetId}`;
      if (seen.has(key)) continue;
      if (!ATTACHABLE_FIELDS.includes(field)) continue;
      seen.add(key);
      requests.push({ assetId, field, resourceType, resourceId });
    }
  }

  return requests;
}

export async function attachContentLibraryAssets(
  request,
  {
    resourceType,
    resourceId,
    mainImageAssets = [],
    galleryAssets = [],
  } = {}
) {
  const requests = buildContentAttachRequests({
    resourceType,
    resourceId,
    mainImageAssets,
    galleryAssets,
  });
  const failures = [];

  for (const entry of requests) {
    try {
      // eslint-disable-next-line no-await-in-loop
      await request(
        `/api/admin/media/${encodeURIComponent(entry.assetId)}/attach`,
        {
          method: 'POST',
          body: {
            resourceType: entry.resourceType,
            resourceId: entry.resourceId,
            field: entry.field,
          },
        }
      );
    } catch (error) {
      if (error?.status === 401) throw error;
      failures.push({
        ...entry,
        message: error?.message || 'The image could not be attached.',
      });
    }
  }

  return {
    attempted: requests.length,
    attached: requests.length - failures.length,
    failures,
  };
}

export function contentAttachWarning(result, resourceLabel = 'record') {
  if (!result || !Array.isArray(result.failures) || !result.failures.length) {
    return '';
  }

  const failed = result.failures.length;
  const details = result.failures
    .slice(0, 3)
    .map((failure) => failure.message)
    .filter(Boolean)
    .join('; ');

  return `${result.attempted} library image ${
    result.attempted === 1 ? 'attachment' : 'attachments'
  } ${result.attempted === 1 ? 'was' : 'were'} requested, but ${failed} could not be attached to the ${resourceLabel}${
    details ? `: ${details}` : '.'
  } The record itself was saved. Choose those images again or attach them from the Media library.`;
}
