import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';

import { AdminBffError } from '../../lib/admin-bff.js';
import { MEDIA_PAGE_SIZE, MEDIA_UPLOAD_MAX_BYTES } from '../../lib/media.js';
import {
  attachAdminMediaAsset,
  buildMediaUploadFormData,
  cleanupAdminMediaOrphans,
  deleteAdminMediaAsset,
  detachAdminMediaReference,
  getAdminMediaAsset,
  listAdminMediaAssets,
  normalizeMediaIds,
  readMediaUploadMultipart,
  updateAdminMediaAsset,
  uploadAdminMediaAsset,
} from '../../lib/media-server.js';

const ASSET_ID = 'a'.repeat(24);
const REFERENCE_ID = 'b'.repeat(24);
const RESOURCE_ID = 'c'.repeat(24);
const USER_ID = 'd'.repeat(24);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ASSET = {
  _id: ASSET_ID,
  publicId: 'tourism/media/hero',
  url: 'https://cdn.example.test/hero.jpg',
  originalName: 'hero.jpg',
  format: 'jpg',
  width: 1200,
  height: 800,
  bytes: 123456,
  folder: 'tourism/media',
  altText: 'A lion in the grass',
  tags: ['wildlife', 'safari'],
  uploadedBy: USER_ID,
  status: 'active',
  referenceCount: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  orphanedAt: null,
  deletedAt: null,
  __v: 0,
};

const REFERENCE = {
  _id: REFERENCE_ID,
  asset: ASSET_ID,
  resourceType: 'tour',
  resourceId: RESOURCE_ID,
  field: 'mainImage',
  createdBy: {
    _id: USER_ID,
    username: 'admin',
    email: 'admin@example.test',
    role: 'admin',
  },
  createdAt: '2026-01-03T00:00:00.000Z',
  updatedAt: '2026-01-03T00:00:00.000Z',
  __v: 0,
};

function createSession(handler) {
  const calls = [];

  return {
    calls,
    async request(path, options) {
      calls.push({ path, options });
      return handler(path, options);
    },
  };
}

function json(data) {
  return { ok: true, data };
}

function isValidationError(error) {
  return (
    error instanceof AdminBffError &&
    error.status === 400 &&
    error.errorCode === 'VALIDATION_ERROR'
  );
}

function uploadForm() {
  const form = new FormData();
  form.append(
    'file',
    new File(['image-bytes'], 'hero.png', { type: 'image/png' })
  );
  form.append('altText', '  A lion in the grass  ');
  form.append('tags', 'wildlife, safari, wildlife');
  form.append('unknown', 'ignored');
  return form;
}

test('normalizeMediaIds converts _id fields and strips __v', () => {
  const normalized = normalizeMediaIds({
    _id: ASSET_ID,
    __v: 0,
    nested: [{ _id: REFERENCE_ID, name: 'child' }],
  });

  assert.deepEqual(normalized, {
    id: ASSET_ID,
    nested: [{ id: REFERENCE_ID, name: 'child' }],
  });
  assert.equal(normalizeMediaIds(null), null);
  assert.equal(normalizeMediaIds('value'), 'value');
});

test('listAdminMediaAssets validates and maps the list envelope', async () => {
  const session = createSession((path) => {
    assert.match(path, /^\/v1\/admin\/media\?/);
    return json({
      status: 'success',
      assets: {
        results: [ASSET],
        page: 2,
        limit: 10,
        totalPages: 3,
        totalResults: 21,
      },
    });
  });

  const result = await listAdminMediaAssets(session, {
    search: ' hero ',
    folder: ' tourism/media ',
    tag: ' wildlife ',
    status: 'orphaned',
    page: '2',
    limit: '10',
  });

  assert.equal(session.calls.length, 1);
  assert.deepEqual(session.calls[0].options, {});
  const url = new URL(session.calls[0].path, 'http://localhost');
  assert.equal(url.pathname, '/v1/admin/media');
  assert.equal(url.searchParams.get('search'), 'hero');
  assert.equal(url.searchParams.get('folder'), 'tourism/media');
  assert.equal(url.searchParams.get('tag'), 'wildlife');
  assert.equal(url.searchParams.get('status'), 'orphaned');
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');

  assert.equal(result.assets.length, 1);
  assert.equal(result.assets[0].id, ASSET_ID);
  assert.equal(result.assets[0]._id, undefined);
  assert.equal(result.assets[0].status, 'active');
  assert.equal(result.assets[0].referenceCount, 1);
  assert.equal(result.page, 2);
  assert.equal(result.limit, 10);
  assert.equal(result.totalPages, 3);
  assert.equal(result.totalResults, 21);

  const defaults = createSession(() =>
    json({
      assets: {
        results: [],
        page: 1,
        limit: MEDIA_PAGE_SIZE,
        totalPages: 0,
        totalResults: 0,
      },
    })
  );
  await listAdminMediaAssets(defaults, {});
  const defaultUrl = new URL(defaults.calls[0].path, 'http://localhost');
  assert.equal(defaultUrl.searchParams.get('page'), '1');
  assert.equal(defaultUrl.searchParams.get('limit'), String(MEDIA_PAGE_SIZE));
  assert.equal(defaultUrl.searchParams.has('search'), false);
  assert.equal(defaultUrl.searchParams.has('status'), false);
});

test('listAdminMediaAssets rejects bad queries and unexpected envelopes', async () => {
  const session = createSession(() => json({}));

  await assert.rejects(
    () => listAdminMediaAssets(session, { status: 'gone' }),
    isValidationError
  );
  await assert.rejects(
    () => listAdminMediaAssets(session, { page: '0' }),
    isValidationError
  );
  await assert.rejects(
    () => listAdminMediaAssets(session, { limit: '101' }),
    isValidationError
  );
  assert.equal(session.calls.length, 0);

  const malformed = createSession(() => json({ assets: null }));
  await assert.rejects(
    () => listAdminMediaAssets(malformed, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );

  const noIds = createSession(() =>
    json({
      assets: { results: [{ name: 'no id' }], page: 1, limit: 12, totalPages: 1, totalResults: 1 },
    })
  );
  await assert.rejects(
    () => listAdminMediaAssets(noIds, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('getAdminMediaAsset validates the id and expands the detail envelope', async () => {
  const session = createSession((path) => {
    assert.equal(path, `/v1/admin/media/${ASSET_ID}`);
    return json({
      status: 'success',
      asset: { ...ASSET, references: [REFERENCE] },
    });
  });

  const asset = await getAdminMediaAsset(session, ASSET_ID);
  assert.equal(asset.id, ASSET_ID);
  assert.equal(asset.references.length, 1);
  assert.equal(asset.references[0].id, REFERENCE_ID);
  assert.equal(asset.references[0].asset, ASSET_ID);
  assert.equal(asset.references[0].createdBy.id, USER_ID);
  assert.equal(asset.references[0].createdBy.username, 'admin');
  assert.equal(asset.references[0]._id, undefined);

  const noCalls = createSession(() => json({}));
  await assert.rejects(
    () => getAdminMediaAsset(noCalls, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(noCalls.calls.length, 0);

  const malformed = createSession(() => json({ asset: {} }));
  await assert.rejects(
    () => getAdminMediaAsset(malformed, ASSET_ID),
    (error) => error instanceof AdminBffError && error.status === 502
  );

  const noReferences = createSession(() => json({ asset: ASSET }));
  const detail = await getAdminMediaAsset(noReferences, ASSET_ID);
  assert.deepEqual(detail.references, []);
});

test('buildMediaUploadFormData whitelists fields and parses tags', () => {
  const target = buildMediaUploadFormData(uploadForm());

  const file = target.get('file');
  assert.equal(file.name, 'hero.png');
  assert.equal(file.type, 'image/png');
  assert.equal(target.get('altText'), 'A lion in the grass');
  assert.equal(target.get('tags'), JSON.stringify(['wildlife', 'safari']));
  assert.equal(target.get('unknown'), null);

  const minimal = new FormData();
  minimal.append('file', new File(['x'], 'a.webp', { type: 'image/webp' }));
  const minimalTarget = buildMediaUploadFormData(minimal);
  assert.equal(minimalTarget.get('altText'), null);
  assert.equal(minimalTarget.get('tags'), '[]');

  const noFile = new FormData();
  noFile.append('altText', 'No file');
  assert.throws(
    () => buildMediaUploadFormData(noFile),
    (error) =>
      isValidationError(error) && Boolean(error.errors?.file)
  );

  const wrongType = new FormData();
  wrongType.append(
    'file',
    new File(['text'], 'notes.txt', { type: 'text/plain' })
  );
  assert.throws(
    () => buildMediaUploadFormData(wrongType),
    (error) =>
      error instanceof AdminBffError &&
      error.status === 415 &&
      error.errorCode === 'MEDIA_FILE_TYPE'
  );

  const tooLarge = new FormData();
  tooLarge.append(
    'file',
    new File([new Uint8Array(MEDIA_UPLOAD_MAX_BYTES + 1)], 'huge.png', {
      type: 'image/png',
    })
  );
  assert.throws(
    () => buildMediaUploadFormData(tooLarge),
    (error) =>
      error instanceof AdminBffError &&
      error.status === 413 &&
      error.errorCode === 'MEDIA_FILE_TOO_LARGE'
  );

  const twoFiles = uploadForm();
  twoFiles.append('file', new File(['x'], 'other.png', { type: 'image/png' }));
  assert.throws(
    () => buildMediaUploadFormData(twoFiles),
    (error) => isValidationError(error)
  );

  const badAlt = new FormData();
  badAlt.append('file', new File(['x'], 'a.png', { type: 'image/png' }));
  badAlt.append('altText', 'x'.repeat(501));
  assert.throws(
    () => buildMediaUploadFormData(badAlt),
    (error) => isValidationError(error) && Boolean(error.errors?.altText)
  );
});

test('readMediaUploadMultipart reads the raw request and applies the allow-list', async () => {
  const source = new FormData();
  source.append(
    'file',
    new File(['image-bytes'], 'hero.png', { type: 'image/png' })
  );
  source.append('altText', 'A lion');
  source.append('tags', 'wildlife, safari');
  source.append('unknown', 'ignored');

  const webRequest = new Request('http://localhost/upload', {
    method: 'POST',
    body: source,
  });
  const contentType = webRequest.headers.get('content-type');
  const buffer = Buffer.from(await webRequest.arrayBuffer());
  const req = Readable.from([buffer]);
  req.headers = {
    'content-type': contentType,
    'content-length': String(buffer.length),
  };

  const parsed = await readMediaUploadMultipart(req);
  assert.equal(parsed.get('file').name, 'hero.png');
  assert.equal(parsed.get('altText'), 'A lion');
  assert.equal(parsed.get('tags'), JSON.stringify(['wildlife', 'safari']));
  assert.equal(parsed.get('unknown'), null);
});

test('uploadAdminMediaAsset posts the whitelisted form to the media endpoint', async () => {
  const form = buildMediaUploadFormData(uploadForm());
  const session = createSession((path, options) => {
    assert.equal(path, '/v1/admin/media');
    assert.equal(options.method, 'POST');
    assert.ok(options.body instanceof FormData);
    assert.equal(options.headers, undefined);
    return json({ status: 'success', asset: ASSET });
  });

  const asset = await uploadAdminMediaAsset(session, form);
  assert.equal(asset.id, ASSET_ID);
  assert.equal(asset.status, 'active');
  assert.equal(asset.referenceCount, 1);
  assert.equal(session.calls.length, 1);

  const malformed = createSession(() => json({}));
  await assert.rejects(
    () => uploadAdminMediaAsset(malformed, form),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('updateAdminMediaAsset sends JSON, an idempotency key, and validates input', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/media/${ASSET_ID}`);
    assert.equal(options.method, 'PATCH');
    assert.deepEqual(options.body, {
      altText: 'New alt',
      tags: ['wildlife', 'safari'],
    });
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return json({
      status: 'success',
      asset: {
        ...ASSET,
        altText: 'New alt',
        references: [REFERENCE],
      },
    });
  });

  const asset = await updateAdminMediaAsset(session, ASSET_ID, {
    altText: '  New alt  ',
    tags: ['wildlife', 'safari', 'wildlife'],
    publicId: 'ignored',
  });
  assert.equal(asset.altText, 'New alt');
  assert.equal(asset.references[0].id, REFERENCE_ID);

  const clears = createSession((path, options) => {
    assert.deepEqual(options.body, { altText: null, tags: [] });
    return json({ asset: { ...ASSET, altText: null, tags: [] } });
  });
  await updateAdminMediaAsset(clears, ASSET_ID, { altText: '', tags: '' });

  const keys = new Set();
  const uniqueKeys = createSession((path, options) => {
    keys.add(options.headers['Idempotency-Key']);
    return json({ asset: ASSET });
  });
  await updateAdminMediaAsset(uniqueKeys, ASSET_ID, { altText: 'one' });
  await updateAdminMediaAsset(uniqueKeys, ASSET_ID, { altText: 'one' });
  assert.equal(keys.size, 2);
  for (const key of keys) assert.match(key, UUID_PATTERN);

  const noCalls = createSession(() => json({}));
  await assert.rejects(
    () => updateAdminMediaAsset(noCalls, ASSET_ID, {}),
    isValidationError
  );
  await assert.rejects(
    () => updateAdminMediaAsset(noCalls, 'bad-id', { altText: 'x' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(noCalls.calls.length, 0);
});

test('attachAdminMediaAsset returns the asset and reference envelope', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/media/${ASSET_ID}/attach`);
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, {
      resourceType: 'tour',
      resourceId: RESOURCE_ID,
      field: 'mainImage',
    });
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return json({ status: 'success', asset: ASSET, reference: REFERENCE });
  });

  const result = await attachAdminMediaAsset(session, ASSET_ID, {
    resourceType: 'tour',
    resourceId: RESOURCE_ID,
    field: 'mainImage',
  });
  assert.equal(result.asset.id, ASSET_ID);
  assert.equal(result.reference.id, REFERENCE_ID);
  assert.equal(result.reference.createdBy.id, USER_ID);

  const noCalls = createSession(() => json({}));
  await assert.rejects(
    () =>
      attachAdminMediaAsset(noCalls, ASSET_ID, {
        resourceType: 'tour',
        resourceId: RESOURCE_ID,
        field: 'cover',
      }),
    isValidationError
  );
  await assert.rejects(
    () =>
      attachAdminMediaAsset(noCalls, ASSET_ID, {
        resourceType: 'destination',
        resourceId: 'nope',
        field: 'cover',
      }),
    isValidationError
  );
  assert.equal(noCalls.calls.length, 0);

  const malformed = createSession(() => json({ asset: ASSET }));
  await assert.rejects(
    () =>
      attachAdminMediaAsset(malformed, ASSET_ID, {
        resourceType: 'destination',
        resourceId: RESOURCE_ID,
        field: 'cover',
      }),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('detachAdminMediaReference sends DELETE with idempotency and validates ids', async () => {
  const session = createSession((path, options) => {
    assert.equal(
      path,
      `/v1/admin/media/${ASSET_ID}/references/${REFERENCE_ID}`
    );
    assert.equal(options.method, 'DELETE');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    assert.equal(options.body, undefined);
    return json({
      status: 'success',
      asset: { ...ASSET, referenceCount: 0, references: [] },
    });
  });

  const asset = await detachAdminMediaReference(
    session,
    ASSET_ID,
    REFERENCE_ID
  );
  assert.equal(asset.referenceCount, 0);
  assert.deepEqual(asset.references, []);

  const noCalls = createSession(() => json({}));
  await assert.rejects(
    () => detachAdminMediaReference(noCalls, ASSET_ID, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => detachAdminMediaReference(noCalls, 'nope', REFERENCE_ID),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(noCalls.calls.length, 0);
});

test('deleteAdminMediaAsset sends DELETE with idempotency and propagates 409', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/media/${ASSET_ID}`);
    assert.equal(options.method, 'DELETE');
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return json({
      status: 'success',
      asset: {
        ...ASSET,
        status: 'deleted',
        referenceCount: 0,
        deletedAt: '2026-02-01T00:00:00.000Z',
      },
    });
  });

  const asset = await deleteAdminMediaAsset(session, ASSET_ID);
  assert.equal(asset.status, 'deleted');
  assert.equal(asset.deletedAt, '2026-02-01T00:00:00.000Z');

  const conflict = Object.assign(new Error('Media asset is still referenced'), {
    status: 409,
    errorCode: 'MEDIA_ASSET_IN_USE',
  });
  const inUse = createSession(() => {
    throw conflict;
  });

  await assert.rejects(
    () => deleteAdminMediaAsset(inUse, ASSET_ID),
    (error) =>
      error === conflict &&
      error.status === 409 &&
      error.errorCode === 'MEDIA_ASSET_IN_USE'
  );

  const noCalls = createSession(() => json({}));
  await assert.rejects(
    () => deleteAdminMediaAsset(noCalls, 'bad-id'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(noCalls.calls.length, 0);
});

test('cleanupAdminMediaOrphans posts the dryRun flag and maps the cleanup summary', async () => {
  const summary = {
    dryRun: true,
    graceHours: 24,
    scanned: 2,
    candidates: [
      {
        _id: ASSET_ID,
        publicId: 'tourism/media/old',
        orphanedAt: '2025-12-01T00:00:00.000Z',
      },
    ],
    deletedCount: 0,
    failures: [],
  };
  const session = createSession((path, options) => {
    assert.equal(path, '/v1/admin/media/cleanup');
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.body, { dryRun: true });
    assert.match(options.headers['Idempotency-Key'], UUID_PATTERN);
    return json({ status: 'success', cleanup: summary });
  });

  const preview = await cleanupAdminMediaOrphans(session, { dryRun: true });
  assert.equal(preview.dryRun, true);
  assert.equal(preview.graceHours, 24);
  assert.equal(preview.scanned, 2);
  assert.equal(preview.candidates[0].id, ASSET_ID);
  assert.equal(preview.deletedCount, 0);
  assert.deepEqual(preview.failures, []);

  const defaults = createSession((path, options) => {
    assert.deepEqual(options.body, { dryRun: true });
    return json({ cleanup: summary });
  });
  await cleanupAdminMediaOrphans(defaults, {});

  const failures = [
    { assetId: ASSET_ID, publicId: 'tourism/media/old', error: 'CDN failed' },
  ];
  const actual = createSession((path, options) => {
    assert.deepEqual(options.body, { dryRun: false });
    return json({
      status: 'success',
      cleanup: {
        ...summary,
        dryRun: false,
        deletedCount: 1,
        failures,
      },
    });
  });
  const cleaned = await cleanupAdminMediaOrphans(actual, { dryRun: false });
  assert.equal(cleaned.dryRun, false);
  assert.equal(cleaned.deletedCount, 1);
  assert.deepEqual(cleaned.failures, failures);

  const noCalls = createSession(() => json({}));
  await assert.rejects(
    () => cleanupAdminMediaOrphans(noCalls, { dryRun: 'yes' }),
    isValidationError
  );
  assert.equal(noCalls.calls.length, 0);

  const malformed = createSession(() => json({ cleanup: {} }));
  await assert.rejects(
    () => cleanupAdminMediaOrphans(malformed, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});
