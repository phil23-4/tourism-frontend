import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EMPTY_MEDIA_FILTERS,
  MEDIA_MAX_PAGE_SIZE,
  MEDIA_PAGE_SIZE,
  MEDIA_TAG_MAX_COUNT,
  MEDIA_TAG_MAX_LENGTH,
  formatMediaBytes,
  formatMediaDateTime,
  formatMediaDimensions,
  isMediaObjectId,
  mediaAssetDisplayName,
  mediaAssetImageAlt,
  mediaCreatorLabel,
  mediaFieldLabel,
  mediaReferenceHref,
  mediaResourceFields,
  mediaResourceTypeLabel,
  mediaStatusLabel,
  mediaStatusTone,
  normalizeMediaAltText,
  normalizeMediaTags,
  parseMediaTags,
  validateMediaAltText,
  validateMediaAttachInput,
  validateMediaCleanupInput,
  validateMediaListQuery,
  validateMediaTags,
  validateMediaUpdateInput,
  validateMediaUploadInput,
} from '../../lib/media.js';

const ASSET_ID = 'a'.repeat(24);
const RESOURCE_ID = 'b'.repeat(24);

test('validateMediaListQuery applies defaults and trims filters', () => {
  const empty = validateMediaListQuery({});

  assert.equal(empty.valid, true);
  assert.deepEqual(empty.value, {
    page: 1,
    limit: MEDIA_PAGE_SIZE,
  });

  const filled = validateMediaListQuery({
    search: '  hero  ',
    folder: '  tourism/media ',
    tag: ' wildlife ',
    status: 'orphaned',
    page: '2',
    limit: '25',
  });

  assert.equal(filled.valid, true);
  assert.deepEqual(filled.value, {
    search: 'hero',
    folder: 'tourism/media',
    tag: 'wildlife',
    status: 'orphaned',
    page: 2,
    limit: 25,
  });

  const arrayValues = validateMediaListQuery({
    search: ['first', 'second'],
    page: ['3'],
  });

  assert.equal(arrayValues.valid, true);
  assert.equal(arrayValues.value.search, 'first');
  assert.equal(arrayValues.value.page, 3);
});

test('validateMediaListQuery rejects invalid filters and pagination', () => {
  const result = validateMediaListQuery({
    folder: 'x'.repeat(201),
    tag: 't'.repeat(51),
    status: 'gone',
    search: 's'.repeat(201),
    page: '0',
    limit: String(MEDIA_MAX_PAGE_SIZE + 1),
  });

  assert.equal(result.valid, false);
  assert.deepEqual(Object.keys(result.errors).sort(), [
    'folder',
    'limit',
    'page',
    'search',
    'status',
    'tag',
  ]);
  assert.equal(result.value.status, undefined);
  assert.equal(result.value.page, undefined);

  assert.equal(validateMediaListQuery({ page: '1.5' }).valid, false);
  assert.equal(validateMediaListQuery({ page: 'abc' }).valid, false);
  assert.equal(validateMediaListQuery({ limit: '0' }).valid, false);
  assert.equal(
    validateMediaListQuery({ limit: String(MEDIA_MAX_PAGE_SIZE) }).valid,
    true
  );
  assert.equal(validateMediaListQuery({ status: 'active' }).valid, true);
  assert.equal(validateMediaListQuery({ status: 'deleted' }).valid, true);
  assert.equal(
    validateMediaListQuery({ status: 'archived' }).errors.status !== undefined,
    true
  );
});

test('isMediaObjectId accepts 24 hex characters and rejects everything else', () => {
  assert.equal(isMediaObjectId(ASSET_ID), true);
  assert.equal(isMediaObjectId('A'.repeat(24)), true);
  assert.equal(isMediaObjectId('a'.repeat(23)), false);
  assert.equal(isMediaObjectId('g'.repeat(24)), false);
  assert.equal(isMediaObjectId(''), false);
  assert.equal(isMediaObjectId(null), false);
  assert.equal(isMediaObjectId(123), false);
});

test('parseMediaTags accepts comma text, arrays and JSON arrays, and dedupes', () => {
  assert.deepEqual(parseMediaTags(' safari, wildlife , safari,, '), [
    'safari',
    'wildlife',
  ]);
  assert.deepEqual(parseMediaTags([' a ', 'a', 'b', '', 5]), ['a', 'b']);
  assert.deepEqual(parseMediaTags('["a","b","a"]'), ['a', 'b']);
  assert.deepEqual(parseMediaTags('not-json, tag'), ['not-json', 'tag']);
  assert.deepEqual(parseMediaTags(''), []);
  assert.deepEqual(parseMediaTags(null), []);
  assert.deepEqual(normalizeMediaTags(['a', ' a ', '', null, 'b']), [
    'a',
    'b',
  ]);
});

test('validateMediaTags enforces the API tag count and length limits', () => {
  const normal = validateMediaTags('one, two, one');
  assert.equal(normal.valid, true);
  assert.deepEqual(normal.value, ['one', 'two']);

  const tooMany = validateMediaTags(
    Array.from({ length: MEDIA_TAG_MAX_COUNT + 1 }, (_, index) => `tag-${index}`)
  );
  assert.equal(tooMany.valid, false);
  assert.match(tooMany.errors.tags, /50 tags/);

  const tooLong = validateMediaTags(['x'.repeat(MEDIA_TAG_MAX_LENGTH + 1)]);
  assert.equal(tooLong.valid, false);
  assert.match(tooLong.errors.tags, /50 characters/);

  const atLimit = validateMediaTags(
    Array.from({ length: MEDIA_TAG_MAX_COUNT }, (_, index) =>
      `${String(index).padStart(2, '0')}${'x'.repeat(MEDIA_TAG_MAX_LENGTH - 2)}`
    )
  );
  assert.equal(atLimit.valid, true);
  assert.equal(atLimit.value.length, MEDIA_TAG_MAX_COUNT);

  assert.equal(validateMediaTags([1, 2]).valid, false);
  assert.equal(validateMediaTags(42).valid, false);
  assert.deepEqual(validateMediaTags(undefined), {
    valid: true,
    errors: {},
    value: [],
  });
});

test('validateMediaAltText trims, clears and enforces 500 characters', () => {
  assert.deepEqual(validateMediaAltText('  A lion  '), {
    valid: true,
    errors: {},
    value: 'A lion',
  });
  assert.equal(validateMediaAltText('').value, null);
  assert.equal(validateMediaAltText('   ').value, null);
  assert.equal(validateMediaAltText(null).value, null);
  assert.equal(validateMediaAltText(undefined).value, null);
  assert.equal(validateMediaAltText('x'.repeat(500)).valid, true);
  assert.equal(validateMediaAltText('x'.repeat(501)).valid, false);
  assert.equal(validateMediaAltText(42).valid, false);
  assert.equal(normalizeMediaAltText('  hello '), 'hello');
  assert.equal(normalizeMediaAltText(''), null);
  assert.equal(normalizeMediaAltText(42), null);
});

test('validateMediaUploadInput defaults and validates upload metadata', () => {
  assert.deepEqual(validateMediaUploadInput({}), {
    valid: true,
    errors: {},
    value: { altText: null, tags: [] },
  });

  const filled = validateMediaUploadInput({
    altText: '  A lion  ',
    tags: 'wildlife, safari',
  });
  assert.equal(filled.valid, true);
  assert.deepEqual(filled.value, {
    altText: 'A lion',
    tags: ['wildlife', 'safari'],
  });

  const invalid = validateMediaUploadInput({
    altText: 'x'.repeat(501),
    tags: 'x'.repeat(51),
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.altText);
  assert.ok(invalid.errors.tags);
});

test('validateMediaUpdateInput requires a field and whitelists the payload', () => {
  const empty = validateMediaUpdateInput({});
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.form);

  const altOnly = validateMediaUpdateInput({ altText: '' });
  assert.equal(altOnly.valid, true);
  assert.deepEqual(altOnly.value, { altText: null });

  const tagsOnly = validateMediaUpdateInput({ tags: 'one, two, one' });
  assert.equal(tagsOnly.valid, true);
  assert.deepEqual(tagsOnly.value, { tags: ['one', 'two'] });

  const both = validateMediaUpdateInput({
    altText: '  New alt  ',
    tags: ['one', 'two'],
    publicId: 'ignored',
    url: 'ignored',
  });
  assert.equal(both.valid, true);
  assert.deepEqual(both.value, {
    altText: 'New alt',
    tags: ['one', 'two'],
  });
  assert.equal('publicId' in both.value, false);

  assert.equal(validateMediaUpdateInput({ altText: 'x'.repeat(501) }).valid, false);
  assert.equal(validateMediaUpdateInput(null).valid, false);
  assert.equal(validateMediaUpdateInput([]).valid, false);
});

test('validateMediaAttachInput restricts fields by resource type', () => {
  const tourMain = validateMediaAttachInput({
    resourceType: 'tour',
    resourceId: RESOURCE_ID,
    field: 'mainImage',
  });
  assert.equal(tourMain.valid, true);
  assert.deepEqual(tourMain.value, {
    resourceType: 'tour',
    resourceId: RESOURCE_ID,
    field: 'mainImage',
  });

  assert.equal(
    validateMediaAttachInput({
      resourceType: 'tour',
      resourceId: RESOURCE_ID,
      field: 'images',
    }).valid,
    true
  );
  assert.equal(
    validateMediaAttachInput({
      resourceType: 'attraction',
      resourceId: RESOURCE_ID,
      field: 'images',
    }).valid,
    true
  );
  assert.equal(
    validateMediaAttachInput({
      resourceType: 'destination',
      resourceId: RESOURCE_ID,
      field: 'cover',
    }).valid,
    true
  );
  assert.equal(
    validateMediaAttachInput({
      resourceType: 'profile',
      resourceId: RESOURCE_ID,
      field: 'photo',
    }).valid,
    true
  );

  const wrongField = validateMediaAttachInput({
    resourceType: 'destination',
    resourceId: RESOURCE_ID,
    field: 'mainImage',
  });
  assert.equal(wrongField.valid, false);
  assert.ok(wrongField.errors.field);

  assert.equal(
    validateMediaAttachInput({
      resourceType: 'profile',
      resourceId: RESOURCE_ID,
      field: 'cover',
    }).valid,
    false
  );
  assert.equal(
    validateMediaAttachInput({
      resourceType: 'tour',
      resourceId: RESOURCE_ID,
      field: 'cover',
    }).valid,
    false
  );
  assert.equal(
    validateMediaAttachInput({
      resourceType: 'booking',
      resourceId: RESOURCE_ID,
      field: 'mainImage',
    }).valid,
    false
  );
  assert.equal(
    validateMediaAttachInput({
      resourceType: 'tour',
      resourceId: 'not-an-object-id',
      field: 'mainImage',
    }).valid,
    false
  );
  assert.equal(
    validateMediaAttachInput({ resourceType: 'tour', resourceId: RESOURCE_ID })
      .valid,
    false
  );

  const trimmed = validateMediaAttachInput({
    resourceType: 'destination',
    resourceId: ` ${RESOURCE_ID} `,
    field: ' cover ',
  });
  assert.equal(trimmed.valid, true);
  assert.equal(trimmed.value.resourceId, RESOURCE_ID);
  assert.equal(trimmed.value.field, 'cover');
});

test('validateMediaCleanupInput defaults to a dry run and requires a boolean', () => {
  assert.deepEqual(validateMediaCleanupInput({}), {
    valid: true,
    errors: {},
    value: { dryRun: true },
  });
  assert.deepEqual(validateMediaCleanupInput({ dryRun: false }).value, {
    dryRun: false,
  });
  assert.equal(validateMediaCleanupInput({ dryRun: 'yes' }).valid, false);
  assert.equal(validateMediaCleanupInput({ dryRun: 1 }).valid, false);
});

test('labels, resource fields and reference links follow the API config', () => {
  assert.equal(mediaStatusLabel('active'), 'Active');
  assert.equal(mediaStatusLabel('orphaned'), 'Orphaned');
  assert.equal(mediaStatusLabel('deleted'), 'Deleted');
  assert.equal(mediaStatusLabel('other'), 'other');
  assert.equal(mediaStatusLabel(''), 'Unknown');
  assert.equal(mediaStatusTone('active'), 'positive');
  assert.equal(mediaStatusTone('orphaned'), 'warning');
  assert.equal(mediaStatusTone('deleted'), 'neutral');
  assert.equal(mediaStatusTone('other'), 'neutral');

  assert.equal(mediaResourceTypeLabel('tour'), 'Tour');
  assert.equal(mediaResourceTypeLabel('unknown'), 'unknown');
  assert.equal(mediaFieldLabel('mainImage'), 'Main image');
  assert.equal(mediaFieldLabel('images'), 'Gallery images');
  assert.equal(mediaFieldLabel('cover'), 'Cover image');
  assert.equal(mediaFieldLabel('photo'), 'Profile photo');

  assert.deepEqual(mediaResourceFields('tour'), ['mainImage', 'images']);
  assert.deepEqual(mediaResourceFields('destination'), ['cover']);
  assert.deepEqual(mediaResourceFields('profile'), ['photo']);
  assert.deepEqual(mediaResourceFields('other'), []);

  assert.equal(
    mediaReferenceHref({ resourceType: 'tour', resourceId: ASSET_ID }),
    `/content/tours/${ASSET_ID}`
  );
  assert.equal(
    mediaReferenceHref({
      resourceType: 'attraction',
      resourceId: ASSET_ID,
    }),
    `/content/attractions/${ASSET_ID}`
  );
  assert.equal(
    mediaReferenceHref({
      resourceType: 'destination',
      resourceId: ASSET_ID,
    }),
    `/content/destinations/${ASSET_ID}`
  );
  assert.equal(
    mediaReferenceHref({ resourceType: 'profile', resourceId: ASSET_ID }),
    ''
  );
  assert.equal(mediaReferenceHref({ resourceType: 'other' }), '');
  assert.equal(mediaReferenceHref(null), '');

  assert.equal(
    mediaAssetDisplayName({ originalName: 'hero.jpg', publicId: 'cdn/hero' }),
    'hero.jpg'
  );
  assert.equal(mediaAssetDisplayName({ altText: 'A lion' }), 'A lion');
  assert.equal(mediaAssetDisplayName({ publicId: 'cdn/hero' }), 'cdn/hero');
  assert.equal(mediaAssetDisplayName(null), 'Untitled asset');
  assert.equal(mediaAssetImageAlt({ altText: 'A lion' }), 'A lion');
  assert.equal(mediaAssetImageAlt({ originalName: 'hero.jpg' }), 'hero.jpg');
  assert.equal(mediaAssetImageAlt(null), 'Media asset');

  assert.equal(mediaCreatorLabel(null), 'Unknown');
  assert.equal(mediaCreatorLabel('64f1c2a9b7e4d3a2c1b0a9f8'), '64f1c2a9b7e4d3a2c1b0a9f8');
  assert.equal(mediaCreatorLabel({ username: 'admin' }), 'admin');
  assert.equal(mediaCreatorLabel({ email: 'admin@example.com' }), 'admin@example.com');
  assert.equal(mediaCreatorLabel({ id: 'user-1' }), 'user-1');
  assert.equal(mediaCreatorLabel({}), 'Unknown');

  assert.deepEqual(EMPTY_MEDIA_FILTERS, {
    search: '',
    folder: '',
    tag: '',
    status: '',
  });
});

test('formatMediaBytes, dimensions and dates handle missing and valid values', () => {
  assert.equal(formatMediaBytes(0), '0 B');
  assert.equal(formatMediaBytes(512), '512 B');
  assert.equal(formatMediaBytes(1536), '1.5 KB');
  assert.equal(formatMediaBytes(1024 * 1024), '1 MB');
  assert.equal(formatMediaBytes(5 * 1024 * 1024), '5 MB');
  assert.equal(formatMediaBytes(null), '');
  assert.equal(formatMediaBytes(undefined), '');
  assert.equal(formatMediaBytes(-1), '');
  assert.equal(formatMediaBytes('nope'), '');

  assert.equal(formatMediaDimensions(1200, 800), '1200 × 800');
  assert.equal(formatMediaDimensions('640', '480'), '640 × 480');
  assert.equal(formatMediaDimensions(0, 800), '');
  assert.equal(formatMediaDimensions(null, null), '');
  assert.equal(formatMediaDimensions('x', 800), '');

  const formatted = formatMediaDateTime('2026-01-02T03:04:05.000Z');
  assert.match(formatted, /2026/);
  assert.match(formatted, /Jan/);
  assert.equal(formatMediaDateTime('not a date'), '');
  assert.equal(formatMediaDateTime(null), '');
  assert.equal(formatMediaDateTime(''), '');
});
