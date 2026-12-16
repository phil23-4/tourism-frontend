import test from 'node:test';
import assert from 'node:assert/strict';

import eligibilityHandler from '../../pages/api/reviews/eligibility.js';
import createReviewHandler from '../../pages/api/reviews/index.js';
import reviewHandler from '../../pages/api/reviews/[reviewId].js';
import mineHandler from '../../pages/api/reviews/mine.js';

process.env.NODE_ENV = 'test';

const TOUR_ID = '64b7a2f0f1a2b3c4d5e6f701';
const ATTRACTION_ID = '64b7a2f0f1a2b3c4d5e6f702';
const REVIEW_ID = '64b7a2f0f1a2b3c4d5e6f704';

const COOKIE = `jwt=access-1; refresh=refresh-1; user=${encodeURIComponent(
  JSON.stringify({ id: 'u1', username: 'tendai', email: 'tendai@example.com', role: 'user' })
)}`;

const OTHER_REVIEW = {
  id: 'review-other',
  review: 'A previous traveller loved this tour.',
  rating: 5,
  user: { id: 'u2', username: 'other' },
  createdAt: '2026-01-10T10:00:00.000Z',
};

const OWN_REVIEW = {
  id: REVIEW_ID,
  review: 'A genuinely excellent experience.',
  rating: 4,
  user: { id: 'u1', username: 'tendai' },
};

const TOUR = {
  id: TOUR_ID,
  name: 'A test tour',
  slug: 'a-test-tour',
  ratingsAverage: 5,
  ratingsQuantity: 1,
  reviews: [OTHER_REVIEW],
};

const ATTRACTION = {
  id: ATTRACTION_ID,
  attractionName: 'A test attraction',
  slug: 'a-test-attraction',
  ratingsAverage: 5,
  ratingsQuantity: 1,
  reviews: [OTHER_REVIEW],
};

const BOOKING = {
  id: 'booking-1',
  user: 'u1',
  status: 'completed',
  departureDate: '2020-01-01T00:00:00.000Z',
  completedAt: '2020-01-04T01:00:00.000Z',
  tour: { id: TOUR_ID, duration: 2, attraction: ATTRACTION_ID },
};

function mockRes() {
  return {
    headers: {},
    statusCode: 200,
    body: undefined,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function makeReq({
  method = 'GET',
  body,
  query = {},
  cookie = COOKIE,
  origin = 'https://app.test',
  host = 'app.test',
} = {}) {
  return {
    method,
    body,
    query,
    headers: { origin, host, cookie },
    socket: {},
  };
}

function apiResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function bookingsPage(bookings = []) {
  return {
    status: 'success',
    bookings: {
      results: bookings,
      page: 1,
      limit: 100,
      totalPages: 1,
      totalResults: bookings.length,
    },
  };
}

test('eligibility returns fresh reviews and the completed-booking decision', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url: String(url), options });

    if (url.endsWith(`/v1/tours/${TOUR_ID}`)) {
      return apiResponse({ status: 'success', tour: TOUR });
    }

    if (String(url).includes('/v1/bookings?')) {
      return apiResponse(bookingsPage([BOOKING]));
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await eligibilityHandler(
    makeReq({ query: { type: 'tour', id: TOUR_ID } }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.eligible, true);
  assert.equal(res.body.reason, null);
  assert.equal(res.body.target.href, '/tours/a-test-tour');
  assert.equal(res.body.reviews.length, 1);
  assert.equal(res.body.canAuthor, true);
  assert.equal(res.body.canManage, true);
  assert.equal(res.body.existingReview, null);
  assert.equal(calls.length, 2);
  assert.ok(
    calls.some((call) =>
      call.options.headers.Authorization === 'Bearer access-1'
    )
  );
});

test('creating a review is blocked unless the caller has a completed activity', async (t) => {
  let posted = false;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith(`/v1/tours/${TOUR_ID}`)) {
      return apiResponse({ status: 'success', tour: TOUR });
    }

    if (String(url).includes('/v1/bookings?')) {
      return apiResponse(bookingsPage([]));
    }

    if (url.endsWith('/v1/reviews') && options.method === 'POST') {
      posted = true;
      return apiResponse({ status: 'success', review: OWN_REVIEW }, 201);
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await createReviewHandler(
    makeReq({
      method: 'POST',
      body: {
        targetType: 'tour',
        targetId: TOUR_ID,
        review: 'A genuinely excellent experience.',
        rating: 4,
      },
    }),
    res
  );

  assert.equal(res.statusCode, 403);
  assert.match(res.body.message, /completed booking/);
  assert.equal(posted, false);
});

test('a completed booking is still blocked until the activity has finished', async (t) => {
  let posted = false;
  const futureBooking = {
    ...BOOKING,
    departureDate: '2999-01-01T00:00:00.000Z',
  };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith(`/v1/tours/${TOUR_ID}`)) {
      return apiResponse({ status: 'success', tour: TOUR });
    }

    if (String(url).includes('/v1/bookings?')) {
      return apiResponse(bookingsPage([futureBooking]));
    }

    if (url.endsWith('/v1/reviews') && options.method === 'POST') {
      posted = true;
      return apiResponse({ status: 'success', review: OWN_REVIEW }, 201);
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await createReviewHandler(
    makeReq({
      method: 'POST',
      body: {
        targetType: 'tour',
        targetId: TOUR_ID,
        review: 'A genuinely excellent experience.',
        rating: 4,
      },
    }),
    res
  );

  assert.equal(res.statusCode, 403);
  assert.match(res.body.message, /not finished yet/);
  assert.equal(posted, false);
});

test('attraction reviews count a completed tour linked to the attraction', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.endsWith(`/v1/attractions/${ATTRACTION_ID}`)) {
      return apiResponse({ status: 'success', attraction: ATTRACTION });
    }

    if (String(url).includes('/v1/bookings?')) {
      return apiResponse(bookingsPage([BOOKING]));
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await eligibilityHandler(
    makeReq({ query: { type: 'attraction', id: ATTRACTION_ID } }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.eligible, true);
  assert.equal(res.body.target.type, 'attraction');
  assert.equal(res.body.target.href, '/attractions/a-test-attraction');
});

test('creating a review forwards the target, content and idempotency key', async (t) => {
  let targetCalls = 0;
  let reviewPost;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith(`/v1/tours/${TOUR_ID}`)) {
      targetCalls += 1;
      const reviews =
        targetCalls === 1 ? [OTHER_REVIEW] : [OWN_REVIEW, OTHER_REVIEW];
      return apiResponse({
        status: 'success',
        tour: { ...TOUR, reviews, ratingsQuantity: reviews.length },
      });
    }

    if (String(url).includes('/v1/bookings?')) {
      return apiResponse(bookingsPage([BOOKING]));
    }

    if (url.endsWith('/v1/reviews') && options.method === 'POST') {
      reviewPost = options;
      return apiResponse({ status: 'success', review: OWN_REVIEW }, 201);
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await createReviewHandler(
    makeReq({
      method: 'POST',
      body: {
        targetType: 'tour',
        targetId: TOUR_ID,
        review: 'A genuinely excellent experience.',
        rating: 4,
      },
    }),
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.review.id, REVIEW_ID);
  assert.equal(res.body.context.reviews.length, 2);
  assert.equal(res.body.context.existingReview.id, REVIEW_ID);
  assert.deepEqual(JSON.parse(reviewPost.body), {
    tour: TOUR_ID,
    review: 'A genuinely excellent experience.',
    rating: 4,
  });
  assert.match(reviewPost.headers['Idempotency-Key'], /^[0-9a-f-]{36}$/i);
});

test('updating a review forwards only review fields and returns fresh context', async (t) => {
  let patchBody;
  const updated = {
    ...OWN_REVIEW,
    review: 'A revised and more useful review.',
    rating: 3,
    tour: TOUR_ID,
  };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith(`/v1/reviews/${REVIEW_ID}`) && options.method === 'PATCH') {
      patchBody = JSON.parse(options.body);
      return apiResponse({ message: 'success', review: updated });
    }

    if (url.endsWith(`/v1/tours/${TOUR_ID}`)) {
      return apiResponse({
        status: 'success',
        tour: { ...TOUR, reviews: [updated, OTHER_REVIEW] },
      });
    }

    if (String(url).includes('/v1/bookings?')) {
      return apiResponse(bookingsPage([BOOKING]));
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await reviewHandler(
    makeReq({
      method: 'PATCH',
      query: { reviewId: REVIEW_ID },
      body: { review: 'A revised and more useful review.', rating: 3, tour: ATTRACTION_ID },
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.deepEqual(patchBody, {
    review: 'A revised and more useful review.',
    rating: 3,
  });
  assert.equal(res.body.context.reviews[0].review, updated.review);
});

test('deleting a review looks up its target, deletes it and returns remaining reviews', async (t) => {
  let deleteOptions;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith(`/v1/reviews/${REVIEW_ID}`) && options.method === 'GET') {
      return apiResponse({
        status: 'success',
        review: { ...OWN_REVIEW, tour: TOUR_ID },
      });
    }

    if (url.endsWith(`/v1/reviews/${REVIEW_ID}`) && options.method === 'DELETE') {
      deleteOptions = options;
      return apiResponse({ message: 'review deleted successfully' });
    }

    if (url.endsWith(`/v1/tours/${TOUR_ID}`)) {
      return apiResponse({
        status: 'success',
        tour: { ...TOUR, reviews: [OTHER_REVIEW] },
      });
    }

    if (String(url).includes('/v1/bookings?')) {
      return apiResponse(bookingsPage([BOOKING]));
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await reviewHandler(
    makeReq({
      method: 'DELETE',
      query: { reviewId: REVIEW_ID },
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.match(JSON.parse(deleteOptions.body).reason, /Deleted from the website/);
  assert.deepEqual(
    res.body.context.reviews.map((review) => review.id),
    ['review-other']
  );
});

test('a review can only be deleted by its author through the BFF', async (t) => {
  let deleteCalled = false;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith(`/v1/reviews/${REVIEW_ID}`) && options.method === 'GET') {
      return apiResponse({
        status: 'success',
        review: { ...OTHER_REVIEW, id: REVIEW_ID, tour: TOUR_ID },
      });
    }

    if (url.endsWith(`/v1/reviews/${REVIEW_ID}`) && options.method === 'DELETE') {
      deleteCalled = true;
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await reviewHandler(
    makeReq({
      method: 'DELETE',
      query: { reviewId: REVIEW_ID },
    }),
    res
  );

  assert.equal(res.statusCode, 403);
  assert.equal(deleteCalled, false);
});

test('my reviews are enriched with their target links', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).includes('/v1/users/me/reviews')) {
      return apiResponse({
        status: 'success',
        review: {
          results: [{ ...OWN_REVIEW, tour: TOUR_ID }],
          page: 1,
          limit: 10,
          totalPages: 1,
          totalResults: 1,
        },
      });
    }

    if (url.endsWith(`/v1/tours/${TOUR_ID}`)) {
      return apiResponse({ status: 'success', tour: TOUR });
    }

    throw new Error(`unexpected request ${url}`);
  });

  const res = mockRes();
  await mineHandler(makeReq({ query: { page: '1' } }), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.totalPages, 1);
  assert.equal(res.body.reviews[0].target.type, 'tour');
  assert.equal(res.body.reviews[0].target.href, '/tours/a-test-tour');
  assert.equal(res.body.reviews[0].target.name, 'A test tour');
});

test('review routes reject invalid targets, non-GET methods and cross-origin writes', async () => {
  const invalid = mockRes();
  await eligibilityHandler(
    makeReq({ query: { type: 'hotel', id: TOUR_ID } }),
    invalid
  );
  assert.equal(invalid.statusCode, 400);

  const postEligibility = mockRes();
  await eligibilityHandler(makeReq({ method: 'POST', query: { type: 'tour', id: TOUR_ID } }), postEligibility);
  assert.equal(postEligibility.statusCode, 405);

  const crossOrigin = mockRes();
  await createReviewHandler(
    makeReq({
      method: 'POST',
      origin: 'https://evil.test',
      body: {
        targetType: 'tour',
        targetId: TOUR_ID,
        review: 'A genuinely excellent experience.',
        rating: 4,
      },
    }),
    crossOrigin
  );
  assert.equal(crossOrigin.statusCode, 403);
});
