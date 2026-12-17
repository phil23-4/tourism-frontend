import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CONTENT_PAGE_SIZE,
  dateInputValue,
  difficultyLabel,
  formatCoordinates,
  galleryUrls,
  imageFilesError,
  imageUrl,
  isCalendarDate,
  isObjectId,
  parseKeywords,
  relationId,
  relationName,
  totalFilesBytes,
  validateAttractionForm,
  validateAttractionListQuery,
  validateContentDeleteReason,
  validateDestinationForm,
  validateDestinationListQuery,
  validateTourForm,
  validateTourListQuery,
} from '../../lib/content.js';

const DESTINATION_ID = 'a'.repeat(24);
const ATTRACTION_ID = 'b'.repeat(24);
const GUIDE_ID = 'c'.repeat(24);

test('content list validators apply defaults and reject bad filters', () => {
  const destinations = validateDestinationListQuery({});
  assert.equal(destinations.valid, true);
  assert.deepEqual(destinations.value, {
    sortBy: 'name:asc',
    page: 1,
    limit: CONTENT_PAGE_SIZE,
  });
  assert.ok(validateDestinationListQuery({ sortBy: 'bad' }).errors.sortBy);

  const attractions = validateAttractionListQuery({
    attractionName: 'Falls',
    destination: DESTINATION_ID,
    sortBy: 'ratingsAverage:desc',
  });
  assert.equal(attractions.valid, true);
  assert.equal(attractions.value.attractionName, 'Falls');
  assert.equal(attractions.value.destination, DESTINATION_ID);
  assert.ok(
    validateAttractionListQuery({ destination: 'nope' }).errors.destination
  );

  const tours = validateTourListQuery({
    difficulty: 'easy',
    attraction: ATTRACTION_ID,
    currency: 'ZiG',
    sortBy: 'price:asc',
  });
  assert.equal(tours.valid, true);
  assert.equal(tours.value.difficulty, 'easy');
  assert.equal(tours.value.attraction, ATTRACTION_ID);
  assert.equal(tours.value.currency, 'ZiG');
  assert.ok(validateTourListQuery({ difficulty: 'hard' }).errors.difficulty);
  assert.ok(validateTourListQuery({ currency: 'EUR' }).errors.currency);
  assert.ok(validateTourListQuery({ attraction: 'nope' }).errors.attraction);
  assert.ok(validateTourListQuery({ page: '0' }).errors.page);
});

test('content input helpers parse dates, keywords and relationships', () => {
  assert.equal(isCalendarDate('2026-12-20'), true);
  assert.equal(isCalendarDate('2026-02-30'), false);
  assert.equal(dateInputValue('2026-12-20T00:00:00.000Z'), '2026-12-20');
  assert.equal(dateInputValue(''), '');
  assert.deepEqual(parseKeywords('falls, river ,, safari'), [
    'falls',
    'river',
    'safari',
  ]);
  assert.equal(isObjectId(DESTINATION_ID), true);
  assert.equal(isObjectId('nope'), false);
  assert.equal(relationId({ id: DESTINATION_ID }), DESTINATION_ID);
  assert.equal(relationId('plain'), 'plain');
  assert.equal(relationName({ attractionName: 'Falls' }), 'Falls');
  assert.equal(difficultyLabel('medium'), 'Medium');
  assert.equal(
    formatCoordinates({ coordinates: [31.0335, -17.8252] }),
    '-17.8252, 31.0335'
  );
  assert.equal(imageUrl({ url: 'https://example.com/a.jpg' }), 'https://example.com/a.jpg');
  assert.deepEqual(
    galleryUrls([{ url: 'https://example.com/a.jpg' }, { url: '' }]),
    ['https://example.com/a.jpg']
  );
});

test('validateDestinationForm checks required values, coordinates and clearing', () => {
  const valid = validateDestinationForm({
    name: 'Harare',
    summary: 'Capital city',
    description: '',
    keywords: 'city, capital',
    latitude: '-17.8252',
    longitude: '31.0335',
  });

  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value.keywords, ['city', 'capital']);
  assert.equal(valid.value.latitude, -17.8252);
  assert.equal(valid.value.longitude, 31.0335);

  const invalid = validateDestinationForm({
    name: '',
    summary: '',
    latitude: '91',
    longitude: '181',
  });
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.summary);
  assert.ok(invalid.errors.latitude);
  assert.ok(invalid.errors.longitude);

  const clearing = validateDestinationForm(
    {
      name: 'Harare',
      summary: 'Capital city',
      description: '',
      latitude: '-17.8',
      longitude: '31.0',
    },
    { original: { description: 'Existing copy' } }
  );
  assert.ok(clearing.errors.description);
});

test('validateAttractionForm validates destination, location and highlight spots', () => {
  const valid = validateAttractionForm({
    attractionName: 'National Museum',
    destination: DESTINATION_ID,
    latitude: '-17.8',
    longitude: '31.0',
    isAccessibleForFree: false,
    publicAccess: true,
    highlightSpots: [
      {
        name: 'Main hall',
        latitude: '-17.81',
        longitude: '31.01',
        description: 'Start here',
      },
    ],
  });

  assert.equal(valid.valid, true);
  assert.equal(valid.value.destination, DESTINATION_ID);
  assert.equal(valid.value.highlightSpots.length, 1);
  assert.deepEqual(valid.value.highlightSpots[0].coordinates, [31.01, -17.81]);

  const invalid = validateAttractionForm({
    attractionName: '',
    destination: '',
    latitude: '',
    longitude: '',
    highlightSpots: [{ latitude: 'nope', longitude: 'nope' }],
  });
  assert.ok(invalid.errors.attractionName);
  assert.ok(invalid.errors.destination);
  assert.ok(invalid.errors.latitude);
  assert.ok(invalid.errors.longitude);
  assert.ok(invalid.errors.highlightSpots);

  const clearing = validateAttractionForm(
    {
      attractionName: 'Museum',
      destination: DESTINATION_ID,
      latitude: '-17.8',
      longitude: '31.0',
      summary: '',
    },
    { original: { summary: 'Existing summary' } }
  );
  assert.ok(clearing.errors.summary);
});

test('validateTourForm validates required fields, dates, locations and guides', () => {
  const valid = validateTourForm({
    name: 'Victoria Falls Safari',
    attraction: ATTRACTION_ID,
    duration: '3',
    maxGroupSize: '10',
    difficulty: 'easy',
    price: '450',
    priceDiscount: '',
    currency: 'USD',
    description: 'A three day safari',
    summary: '',
    category: '',
    startDates: ['2027-01-05', '2027-02-10'],
    locations: [
      {
        address: 'Victoria Falls',
        latitude: '-17.9',
        longitude: '25.8',
        day: '1',
      },
    ],
    guides: [GUIDE_ID],
  });

  assert.equal(valid.valid, true);
  assert.equal(valid.value.duration, 3);
  assert.equal(valid.value.price, 450);
  assert.deepEqual(valid.value.locations[0].coordinates, [25.8, -17.9]);
  assert.equal(valid.value.locations[0].day, 1);
  assert.deepEqual(valid.value.guides, [GUIDE_ID]);

  const invalid = validateTourForm({
    name: 'short',
    attraction: '',
    duration: '0',
    maxGroupSize: '0',
    difficulty: 'hard',
    price: '-1',
    priceDiscount: '500',
    currency: 'EUR',
    description: '',
    startDates: ['2026-02-30'],
    locations: [{ latitude: '100', longitude: '0' }],
    guides: [],
  });
  for (const field of [
    'name',
    'attraction',
    'duration',
    'maxGroupSize',
    'difficulty',
    'price',
    'currency',
    'description',
    'startDates',
    'locations',
    'guides',
  ]) {
    assert.ok(invalid.errors[field], `expected ${field} error`);
  }

  const discount = validateTourForm({
    name: 'Victoria Falls Safari',
    attraction: ATTRACTION_ID,
    duration: '3',
    maxGroupSize: '10',
    difficulty: 'easy',
    price: '450',
    priceDiscount: '450',
    currency: 'USD',
    description: 'A three day safari',
    startDates: ['2027-01-05'],
    locations: [{ latitude: '-17.9', longitude: '25.8' }],
    guides: [GUIDE_ID],
  });
  assert.ok(discount.errors.priceDiscount);

  const clearing = validateTourForm(
    {
      name: 'Victoria Falls Safari',
      attraction: ATTRACTION_ID,
      duration: '3',
      maxGroupSize: '10',
      difficulty: 'easy',
      price: '450',
      priceDiscount: '',
      currency: 'USD',
      description: 'A three day safari',
      summary: '',
      startDates: ['2027-01-05'],
      locations: [{ latitude: '-17.9', longitude: '25.8' }],
      guides: [GUIDE_ID],
    },
    { original: { summary: 'Old', priceDiscount: 50 } }
  );
  assert.ok(clearing.errors.summary);
  assert.ok(clearing.errors.priceDiscount);
});

test('file and delete reason helpers enforce upload limits', () => {
  assert.equal(imageFilesError([], { maxCount: 1 }), '');
  assert.match(
    imageFilesError([{ type: 'text/plain', size: 10 }], { maxCount: 1 }),
    /JPEG/
  );
  assert.match(
    imageFilesError(
      [
        { type: 'image/png', size: 10 },
        { type: 'image/png', size: 10 },
      ],
      { maxCount: 1 }
    ),
    /up to 1/
  );
  assert.equal(
    totalFilesBytes([
      { size: 100 },
      { size: 50 },
      null,
    ]),
    150
  );
  assert.deepEqual(validateContentDeleteReason('  Duplicate  '), {
    valid: true,
    message: '',
    value: 'Duplicate',
  });
  assert.equal(validateContentDeleteReason('x'.repeat(501)).valid, false);
});
