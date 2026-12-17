import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  deleteAdminReview,
  getAdminReview,
  listAdminReviewReports,
  listAdminReviews,
  resolveAdminReviewReport,
  setAdminReviewStatus,
} from '../../lib/review-server.js';

const REVIEW_ID = 'a'.repeat(24);
const TOUR_ID = 'b'.repeat(24);
const ATTRACTION_ID = 'c'.repeat(24);
const REPORT_ID = 'd'.repeat(24);
const USER_ID = 'e'.repeat(24);

const REVIEW = {
  id: REVIEW_ID,
  review: 'A very good experience',
  rating: 5,
  status: 'published',
  reportedCount: 0,
  user: { id: USER_ID, username: 'Tendai' },
  tour: TOUR_ID,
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

test('listAdminReviews maps filters and enriches reviewed targets', async () => {
  const session = createSession((path) => {
    if (path.startsWith('/v1/reviews?')) {
      return json({
        review: {
          results: [
            { ...REVIEW },
            { ...REVIEW, id: 'f'.repeat(24), tour: undefined, attraction: ATTRACTION_ID },
          ],
          page: 1,
          limit: 10,
          totalPages: 1,
          totalResults: 2,
        },
      });
    }

    if (path === `/v1/tours/${TOUR_ID}`) {
      return json({ tour: { id: TOUR_ID, name: 'Victoria Falls', slug: 'victoria-falls' } });
    }

    if (path === `/v1/attractions/${ATTRACTION_ID}`) {
      return json({
        attraction: { id: ATTRACTION_ID, attractionName: 'Great Zimbabwe', slug: 'great-zimbabwe' },
      });
    }

    throw new Error(`Unexpected request: ${path}`);
  });

  const result = await listAdminReviews(session, {
    status: 'all',
    rating: '5',
    tour: TOUR_ID,
    sortBy: '-rating',
    page: '1',
    limit: '10',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/reviews');
  assert.equal(url.searchParams.get('includeHidden'), 'true');
  assert.equal(url.searchParams.get('status'), null);
  assert.equal(url.searchParams.get('rating'), '5');
  assert.equal(url.searchParams.get('tour'), TOUR_ID);
  assert.equal(url.searchParams.get('sortBy'), '-rating');
  assert.equal(url.searchParams.get('page'), '1');
  assert.equal(url.searchParams.get('limit'), '10');

  assert.equal(result.totalResults, 2);
  assert.equal(result.reviews[0].target.name, 'Victoria Falls');
  assert.equal(result.reviews[1].target.name, 'Great Zimbabwe');
});

test('listAdminReviews maps a specific status without includeHidden', async () => {
  const session = createSession((path) => {
    if (path.startsWith('/v1/reviews?')) {
      return json({
        review: {
          results: [],
          page: 1,
          limit: 10,
          totalPages: 0,
          totalResults: 0,
        },
      });
    }
    throw new Error(`Unexpected request: ${path}`);
  });

  await listAdminReviews(session, { status: 'hidden' });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.searchParams.get('status'), 'hidden');
  assert.equal(url.searchParams.get('includeHidden'), null);
});

test('listAdminReviews rejects invalid queries and unexpected responses', async () => {
  let called = false;
  const invalidSession = createSession(() => {
    called = true;
    return json({});
  });
  await assert.rejects(
    () => listAdminReviews(invalidSession, { status: 'deleted' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(called, false);

  const malformed = createSession(() => json({ review: null }));
  await assert.rejects(
    () => listAdminReviews(malformed, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('getAdminReview loads the review and its reports and resolves targets', async () => {
  const report = {
    id: REPORT_ID,
    reason: 'spam',
    status: 'pending',
    review: { ...REVIEW },
    reporter: { id: USER_ID, username: 'Reporter' },
  };
  const session = createSession((path) => {
    if (path === `/v1/reviews/${REVIEW_ID}`) {
      return json({ review: { ...REVIEW, status: 'flagged', reportedCount: 1 } });
    }
    if (path.startsWith('/v1/reviews/reports?')) {
      return json({ reports: { results: [report], page: 1, limit: 100, totalPages: 1, totalResults: 1 } });
    }
    if (path === `/v1/tours/${TOUR_ID}`) {
      return json({ tour: { id: TOUR_ID, name: 'Victoria Falls', slug: 'victoria-falls' } });
    }
    throw new Error(`Unexpected request: ${path}`);
  });

  const result = await getAdminReview(session, REVIEW_ID);

  assert.equal(result.review.status, 'flagged');
  assert.equal(result.review.target.name, 'Victoria Falls');
  assert.equal(result.reports.length, 1);
  assert.equal(result.reports[0].review.target.name, 'Victoria Falls');
});

test('getAdminReview validates ids, handles missing reviews and tolerates a missing reports route', async () => {
  const noCalls = createSession(() => json({}));
  await assert.rejects(
    () => getAdminReview(noCalls, 'not-an-id'),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(noCalls.calls.length, 0);

  const missing = createSession(() => json({ review: null }));
  await assert.rejects(
    () => getAdminReview(missing, REVIEW_ID),
    (error) => error instanceof AdminBffError && error.status === 404
  );

  const noReportsRoute = createSession((path) => {
    if (path === `/v1/reviews/${REVIEW_ID}`) {
      return json({ review: { ...REVIEW } });
    }
    if (path.startsWith('/v1/reviews/reports?')) {
      throw Object.assign(new Error('Not found'), { status: 404 });
    }
    if (path === `/v1/tours/${TOUR_ID}`) {
      return json({ tour: { id: TOUR_ID, name: 'Victoria Falls', slug: 'victoria-falls' } });
    }
    throw new Error(`Unexpected request: ${path}`);
  });

  const result = await getAdminReview(noReportsRoute, REVIEW_ID);
  assert.deepEqual(result.reports, []);
  assert.equal(result.review.target.name, 'Victoria Falls');
});

test('listAdminReviewReports maps filters and hydrates string reviews', async () => {
  const session = createSession((path) => {
    if (path.startsWith('/v1/reviews/reports?')) {
      return json({
        reports: {
          results: [
            {
              id: REPORT_ID,
              reason: 'spam',
              status: 'pending',
              review: REVIEW_ID,
              reporter: { id: USER_ID, username: 'Reporter' },
            },
          ],
          page: 2,
          limit: 10,
          totalPages: 3,
          totalResults: 21,
        },
      });
    }
    if (path === `/v1/reviews/${REVIEW_ID}`) {
      return json({ review: { ...REVIEW } });
    }
    if (path === `/v1/tours/${TOUR_ID}`) {
      return json({ tour: { id: TOUR_ID, name: 'Victoria Falls', slug: 'victoria-falls' } });
    }
    throw new Error(`Unexpected request: ${path}`);
  });

  const result = await listAdminReviewReports(session, {
    status: 'pending',
    reason: 'spam',
    review: REVIEW_ID,
    reporter: USER_ID,
    page: '2',
    limit: '10',
  });
  const url = new URL(session.calls[0].path, 'http://localhost');

  assert.equal(url.pathname, '/v1/reviews/reports');
  assert.equal(url.searchParams.get('status'), 'pending');
  assert.equal(url.searchParams.get('reason'), 'spam');
  assert.equal(url.searchParams.get('review'), REVIEW_ID);
  assert.equal(url.searchParams.get('reporter'), USER_ID);
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('limit'), '10');
  assert.equal(result.page, 2);
  assert.equal(result.totalPages, 3);
  assert.equal(result.reports[0].review.target.name, 'Victoria Falls');
});

test('listAdminReviewReports rejects invalid queries and malformed responses', async () => {
  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => listAdminReviewReports(invalid, { reason: 'rude' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);

  const malformed = createSession(() => json({ reports: null }));
  await assert.rejects(
    () => listAdminReviewReports(malformed, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('resolveAdminReviewReport validates and forwards the decision', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/reviews/reports/${REPORT_ID}`);
    assert.equal(options.method, 'PATCH');
    assert.deepEqual(options.body, {
      status: 'resolved',
      action: 'hide',
      resolution: 'Removed as spam',
    });
    return json({
      report: { id: REPORT_ID, status: 'resolved' },
      review: { ...REVIEW, status: 'hidden' },
    });
  });

  const result = await resolveAdminReviewReport(session, REPORT_ID, {
    status: 'resolved',
    action: 'hide',
    resolution: 'Removed as spam',
  });
  assert.equal(result.report.status, 'resolved');
  assert.equal(result.review.status, 'hidden');

  const invalidId = createSession(() => json({}));
  await assert.rejects(
    () => resolveAdminReviewReport(invalidId, 'nope', { status: 'resolved' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalidId.calls.length, 0);

  const invalidDecision = createSession(() => json({}));
  await assert.rejects(
    () => resolveAdminReviewReport(invalidDecision, REPORT_ID, { status: 'pending' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalidDecision.calls.length, 0);

  const malformed = createSession(() => json({}));
  await assert.rejects(
    () => resolveAdminReviewReport(malformed, REPORT_ID, { status: 'dismissed' }),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('setAdminReviewStatus validates and forwards the status change', async () => {
  const session = createSession((path, options) => {
    if (path === `/v1/reviews/${REVIEW_ID}/status`) {
      assert.equal(options.method, 'PATCH');
      assert.deepEqual(options.body, {
        status: 'hidden',
        reason: 'Policy violation',
      });
      return json({ review: { ...REVIEW, status: 'hidden' } });
    }
    if (path === `/v1/tours/${TOUR_ID}`) {
      return json({ tour: { id: TOUR_ID, name: 'Victoria Falls', slug: 'victoria-falls' } });
    }
    throw new Error(`Unexpected request: ${path}`);
  });

  const updated = await setAdminReviewStatus(session, REVIEW_ID, {
    status: 'hidden',
    reason: 'Policy violation',
  });

  assert.equal(updated.status, 'hidden');
  assert.equal(updated.target.name, 'Victoria Falls');

  const invalid = createSession(() => json({}));
  await assert.rejects(
    () => setAdminReviewStatus(invalid, REVIEW_ID, { status: 'flagged' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);
});

test('deleteAdminReview defaults the deletion reason and validates input', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/reviews/${REVIEW_ID}`);
    assert.equal(options.method, 'DELETE');
    assert.deepEqual(options.body, { reason: 'Deleted by an administrator' });
    return json({ message: 'review deleted successfully' });
  });

  const result = await deleteAdminReview(session, REVIEW_ID, { reason: '' });
  assert.equal(result.message, 'review deleted successfully');

  const invalidId = createSession(() => json({}));
  await assert.rejects(
    () => deleteAdminReview(invalidId, 'nope', {}),
    (error) => error instanceof AdminBffError && error.status === 400
  );

  const invalidReason = createSession(() => json({}));
  await assert.rejects(
    () => deleteAdminReview(invalidReason, REVIEW_ID, { reason: 'x'.repeat(501) }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalidReason.calls.length, 0);
});
