import test from 'node:test';
import assert from 'node:assert/strict';

import {
  attachContentLibraryAssets,
  buildContentAttachRequests,
  contentAssetId,
  contentAttachWarning,
} from '../../lib/content-media.js';

const TOUR_ID = 'a'.repeat(24);
const MAIN_ID = 'b'.repeat(24);
const GALLERY_A = 'c'.repeat(24);
const GALLERY_B = 'd'.repeat(24);

test('contentAssetId reads id, _id and assetId shapes', () => {
  assert.equal(contentAssetId({ id: MAIN_ID }), MAIN_ID);
  assert.equal(contentAssetId({ _id: GALLERY_A }), GALLERY_A);
  assert.equal(contentAssetId({ assetId: GALLERY_B }), GALLERY_B);
  assert.equal(contentAssetId({ id: ` ${MAIN_ID} ` }), MAIN_ID);
  assert.equal(contentAssetId(null), '');
});

test('buildContentAttachRequests plans one main image and deduplicated gallery attachments', () => {
  const requests = buildContentAttachRequests({
    resourceType: 'tour',
    resourceId: TOUR_ID,
    mainImageAssets: [{ id: MAIN_ID }, { id: GALLERY_A }],
    galleryAssets: [
      { id: GALLERY_A },
      { id: GALLERY_A },
      { id: GALLERY_B },
      { id: 'not-an-id' },
    ],
  });

  assert.deepEqual(requests, [
    {
      assetId: MAIN_ID,
      field: 'mainImage',
      resourceType: 'tour',
      resourceId: TOUR_ID,
    },
    {
      assetId: GALLERY_A,
      field: 'images',
      resourceType: 'tour',
      resourceId: TOUR_ID,
    },
    {
      assetId: GALLERY_B,
      field: 'images',
      resourceType: 'tour',
      resourceId: TOUR_ID,
    },
  ]);
});

test('buildContentAttachRequests ignores unsupported resources and invalid ids', () => {
  assert.deepEqual(
    buildContentAttachRequests({
      resourceType: 'destination',
      resourceId: TOUR_ID,
      mainImageAssets: [{ id: MAIN_ID }],
    }),
    []
  );
  assert.deepEqual(
    buildContentAttachRequests({
      resourceType: 'attraction',
      resourceId: 'not-an-object-id',
      mainImageAssets: [{ id: MAIN_ID }],
    }),
    []
  );
  assert.deepEqual(
    buildContentAttachRequests({
      resourceType: 'attraction',
      resourceId: TOUR_ID,
      mainImageAssets: [],
      galleryAssets: [],
    }),
    []
  );
});

test('attachContentLibraryAssets posts the attach API shape and reports success', async () => {
  const calls = [];
  const request = async (path, options) => {
    calls.push({ path, options });
    return { asset: { id: MAIN_ID } };
  };

  const result = await attachContentLibraryAssets(request, {
    resourceType: 'tour',
    resourceId: TOUR_ID,
    mainImageAssets: [{ id: MAIN_ID }],
    galleryAssets: [{ id: GALLERY_A }, { id: GALLERY_B }],
  });

  assert.equal(result.attempted, 3);
  assert.equal(result.attached, 3);
  assert.deepEqual(result.failures, []);
  assert.equal(calls.length, 3);
  assert.equal(calls[0].path, `/api/admin/media/${MAIN_ID}/attach`);
  assert.deepEqual(calls[0].options, {
    method: 'POST',
    body: {
      resourceType: 'tour',
      resourceId: TOUR_ID,
      field: 'mainImage',
    },
  });
  assert.equal(calls[1].options.body.field, 'images');
});

test('attachContentLibraryAssets records partial failures without throwing', async () => {
  const request = async (path) => {
    if (path.includes(GALLERY_A)) {
      const error = new Error('Media asset not found');
      error.status = 404;
      throw error;
    }
    return { asset: { id: MAIN_ID } };
  };

  const result = await attachContentLibraryAssets(request, {
    resourceType: 'attraction',
    resourceId: TOUR_ID,
    mainImageAssets: [{ id: MAIN_ID }],
    galleryAssets: [{ id: GALLERY_A }],
  });

  assert.equal(result.attempted, 2);
  assert.equal(result.attached, 1);
  assert.equal(result.failures.length, 1);
  assert.equal(result.failures[0].field, 'images');
  assert.equal(result.failures[0].assetId, GALLERY_A);
  assert.equal(result.failures[0].message, 'Media asset not found');

  const warning = contentAttachWarning(result, 'attraction');
  assert.match(warning, /2 library image attachments were requested/);
  assert.match(warning, /Media asset not found/);
  assert.match(warning, /The record itself was saved/);
  assert.equal(
    contentAttachWarning({ attempted: 0, attached: 0, failures: [] }),
    ''
  );
});

test('attachContentLibraryAssets rethrows authentication failures', async () => {
  const request = async () => {
    const error = new Error('Please sign in again.');
    error.status = 401;
    throw error;
  };

  await assert.rejects(
    () =>
      attachContentLibraryAssets(request, {
        resourceType: 'tour',
        resourceId: TOUR_ID,
        mainImageAssets: [{ id: MAIN_ID }],
      }),
    (error) => error.status === 401
  );
});
