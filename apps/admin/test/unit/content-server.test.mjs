import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  DESTINATION_FORM_SPEC,
  buildAllowedFormData,
  createAdminAttraction,
  createAdminDestination,
  createAdminTour,
  deleteAdminAttraction,
  deleteAdminDestination,
  deleteAdminTour,
  getAdminAttraction,
  getAdminDestination,
  getAdminTour,
  listAdminAttractions,
  listAdminDestinations,
  listAdminTours,
  readContentMultipart,
  updateAdminAttraction,
  updateAdminDestination,
  updateAdminTour,
} from '../../lib/content-server.js';

const DESTINATION_ID = 'a'.repeat(24);
const ATTRACTION_ID = 'b'.repeat(24);
const TOUR_ID = 'c'.repeat(24);

const DESTINATION = {
  id: DESTINATION_ID,
  name: 'Harare',
  slug: 'harare',
  summary: 'Capital city',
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

function makeFormData() {
  const form = new FormData();
  form.append('name', 'Harare');
  form.append('summary', 'Capital city');
  form.append('description', '');
  form.append('keywords', JSON.stringify(['city']));
  form.append(
    'location',
    JSON.stringify({ type: 'Point', coordinates: [31.0, -17.8] })
  );
  form.append('unknown', 'ignored');
  return form;
}

test('buildAllowedFormData filters fields and forwards files and JSON', () => {
  const source = makeFormData();
  const file = new File(['image'], 'cover.png', { type: 'image/png' });
  source.append('cover', file);

  const target = buildAllowedFormData(source, DESTINATION_FORM_SPEC);

  assert.equal(target.get('name'), 'Harare');
  assert.equal(target.get('summary'), 'Capital city');
  assert.equal(target.get('description'), null);
  assert.equal(target.get('keywords'), '["city"]');
  assert.equal(
    target.get('location'),
    '{"type":"Point","coordinates":[31,-17.8]}'
  );
  assert.equal(target.get('unknown'), null);
  const forwarded = target.get('cover');
  assert.equal(forwarded.name, 'cover.png');
  assert.equal(forwarded.type, 'image/png');
});

test('buildAllowedFormData rejects invalid JSON and files', () => {
  const invalidJson = makeFormData();
  invalidJson.set('location', '{nope');

  assert.throws(
    () => buildAllowedFormData(invalidJson, DESTINATION_FORM_SPEC),
    (error) => error instanceof AdminBffError && error.status === 400
  );

  const tooMany = makeFormData();
  tooMany.append('cover', new File(['a'], 'a.png', { type: 'image/png' }));
  tooMany.append('cover', new File(['b'], 'b.png', { type: 'image/png' }));
  assert.throws(
    () => buildAllowedFormData(tooMany, DESTINATION_FORM_SPEC),
    (error) => error instanceof AdminBffError && error.status === 400
  );

  const badType = makeFormData();
  badType.append('cover', new File(['a'], 'a.txt', { type: 'text/plain' }));
  assert.throws(
    () => buildAllowedFormData(badType, DESTINATION_FORM_SPEC),
    (error) => error instanceof AdminBffError && error.status === 400
  );
});

test('readContentMultipart parses a multipart request and applies the field allow-list', async () => {
  const form = new FormData();
  form.append('name', 'Harare');
  form.append('summary', 'Capital city');
  form.append('keywords', JSON.stringify(['city']));
  form.append(
    'location',
    JSON.stringify({ type: 'Point', coordinates: [31.0, -17.8] })
  );
  form.append('cover', new File(['image'], 'cover.png', { type: 'image/png' }));

  const webRequest = new Request('http://localhost/upload', {
    method: 'POST',
    body: form,
  });
  const contentType = webRequest.headers.get('content-type');
  const buffer = Buffer.from(await webRequest.arrayBuffer());
  const req = Readable.from([buffer]);
  req.headers = {
    'content-type': contentType,
    'content-length': String(buffer.length),
  };

  const parsed = await readContentMultipart(req, DESTINATION_FORM_SPEC);

  assert.equal(parsed.get('name'), 'Harare');
  assert.equal(parsed.get('summary'), 'Capital city');
  assert.equal(parsed.get('keywords'), '["city"]');
  const cover = parsed.get('cover');
  assert.equal(cover.name, 'cover.png');
  assert.equal(cover.type, 'image/png');
});

test('destination server operations map list, detail, create, update and delete', async () => {
  const list = createSession((path) => {
    if (path.startsWith('/v1/destinations?')) {
      return json({
        destinations: {
          results: [DESTINATION],
          page: 1,
          limit: 10,
          totalPages: 1,
          totalResults: 1,
        },
      });
    }
    throw new Error(`Unexpected request: ${path}`);
  });
  const listed = await listAdminDestinations(list, {
    name: 'Harare',
    sortBy: 'name:asc',
  });
  const listUrl = new URL(list.calls[0].path, 'http://localhost');
  assert.equal(listUrl.searchParams.get('name'), 'Harare');
  assert.equal(listUrl.searchParams.get('sortBy'), 'name:asc');
  assert.equal(listed.destinations.length, 1);

  const detail = createSession((path) => {
    assert.equal(path, `/v1/destinations/${DESTINATION_ID}`);
    return json(DESTINATION);
  });
  assert.equal(
    (await getAdminDestination(detail, DESTINATION_ID)).name,
    'Harare'
  );

  const create = createSession((path, options) => {
    assert.equal(path, '/v1/destinations');
    assert.equal(options.method, 'POST');
    assert.ok(options.body instanceof FormData);
    return json(DESTINATION);
  });
  assert.equal(
    (await createAdminDestination(create, makeFormData())).id,
    DESTINATION_ID
  );

  const update = createSession((path, options) => {
    assert.equal(path, `/v1/destinations/${DESTINATION_ID}`);
    assert.equal(options.method, 'PATCH');
    return json({ status: 'success', destination: DESTINATION });
  });
  assert.equal(
    (
      await updateAdminDestination(
        update,
        DESTINATION_ID,
        new FormData()
      )
    ).name,
    'Harare'
  );

  const remove = createSession((path, options) => {
    assert.match(path, new RegExp(`^/v1/destinations/${DESTINATION_ID}\\?reason=`));
    assert.equal(options.method, 'DELETE');
    return json(null);
  });
  const deleted = await deleteAdminDestination(
    remove,
    DESTINATION_ID,
    'Duplicate'
  );
  assert.match(deleted.message, /deleted/);
});

test('attraction and tour server operations map list, detail, update and delete', async () => {
  const attraction = {
    id: ATTRACTION_ID,
    attractionName: 'Falls',
    slug: 'falls',
  };
  const listAttractions = createSession((path) => {
    if (path.startsWith('/v1/attractions?')) {
      return json({
        attractions: {
          results: [attraction],
          page: 1,
          limit: 10,
          totalPages: 1,
          totalResults: 1,
        },
      });
    }
    throw new Error(`Unexpected request: ${path}`);
  });
  const attractions = await listAdminAttractions(listAttractions, {
    destination: DESTINATION_ID,
  });
  assert.equal(attractions.attractions.length, 1);

  const attractionDetail = createSession((path) => {
    assert.equal(path, `/v1/attractions/${ATTRACTION_ID}`);
    return json({ attraction });
  });
  assert.equal(
    (await getAdminAttraction(attractionDetail, ATTRACTION_ID))
      .attractionName,
    'Falls'
  );

  const attractionUpdate = createSession((path, options) => {
    assert.equal(path, `/v1/attractions/${ATTRACTION_ID}`);
    assert.equal(options.method, 'PATCH');
    return json({ message: 'Attraction Updated Successfully!', data: attraction });
  });
  assert.equal(
    (
      await updateAdminAttraction(
        attractionUpdate,
        ATTRACTION_ID,
        new FormData()
      )
    ).id,
    ATTRACTION_ID
  );

  const tour = { id: TOUR_ID, name: 'Falls Safari', slug: 'falls-safari' };
  const listTours = createSession((path) => {
    if (path.startsWith('/v1/tours?')) {
      return json({
        tour: {
          results: [tour],
          page: 1,
          limit: 10,
          totalPages: 1,
          totalResults: 1,
        },
      });
    }
    throw new Error(`Unexpected request: ${path}`);
  });
  const tours = await listAdminTours(listTours, {
    difficulty: 'easy',
    attraction: ATTRACTION_ID,
  });
  assert.equal(tours.tours.length, 1);

  const tourDetail = createSession((path) => {
    assert.equal(path, `/v1/tours/${TOUR_ID}`);
    return json({ tour });
  });
  assert.equal((await getAdminTour(tourDetail, TOUR_ID)).name, 'Falls Safari');

  const tourCreate = createSession((path, options) => {
    assert.equal(path, '/v1/tours');
    assert.equal(options.method, 'POST');
    return json({ tour });
  });
  assert.equal(
    (await createAdminTour(tourCreate, new FormData())).id,
    TOUR_ID
  );

  const tourUpdate = createSession((path, options) => {
    assert.equal(path, `/v1/tours/${TOUR_ID}`);
    assert.equal(options.method, 'PATCH');
    return json({ message: 'Tour Updated Successfully!', data: tour });
  });
  assert.equal(
    (await updateAdminTour(tourUpdate, TOUR_ID, new FormData())).id,
    TOUR_ID
  );

  const tourDelete = createSession((path, options) => {
    assert.match(path, new RegExp(`^/v1/tours/${TOUR_ID}\\?reason=`));
    assert.equal(options.method, 'DELETE');
    return json(null);
  });
  assert.match(
    (await deleteAdminTour(tourDelete, TOUR_ID, '')).message,
    /deleted/
  );

  const attractionDelete = createSession((path, options) => {
    assert.match(path, new RegExp(`^/v1/attractions/${ATTRACTION_ID}\\?reason=`));
    assert.equal(options.method, 'DELETE');
    return json(null);
  });
  assert.match(
    (await deleteAdminAttraction(attractionDelete, ATTRACTION_ID, '')).message,
    /deleted/
  );
});

test('content server operations validate ids, queries and response shapes', async () => {
  const noCalls = createSession(() => json({}));
  await assert.rejects(
    () => getAdminDestination(noCalls, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => getAdminAttraction(noCalls, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => getAdminTour(noCalls, 'nope'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(noCalls.calls.length, 0);

  await assert.rejects(
    () => listAdminDestinations(noCalls, { sortBy: 'bad' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => listAdminAttractions(noCalls, { destination: 'nope' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  await assert.rejects(
    () => listAdminTours(noCalls, { difficulty: 'hard' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );

  const malformed = createSession(() => json({ destinations: null }));
  await assert.rejects(
    () => listAdminDestinations(malformed, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );

  const createMalformed = createSession(() => json({}));
  await assert.rejects(
    () => createAdminAttraction(createMalformed, new FormData()),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});
