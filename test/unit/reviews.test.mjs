import test from 'node:test';
import assert from 'node:assert/strict';

import {
  activityEndsAt,
  assessReviewEligibility,
  bookingMatchesTarget,
  canAuthorReviews,
  canManageReviews,
  canModerateReviews,
  findReviewByAuthor,
  isCompletedActivity,
  reviewAuthorId,
  reviewEligibilityMessage,
  summarizeReviews,
  validateReviewInput,
  validateReviewTarget,
  validateReviewUpdate,
} from '../../lib/reviews.js';

const TOUR_ID = '64b7a2f0f1a2b3c4d5e6f701';
const ATTRACTION_ID = '64b7a2f0f1a2b3c4d5e6f702';
const USER_ID = '64b7a2f0f1a2b3c4d5e6f703';

const completedBooking = {
  id: 'booking-1',
  user: USER_ID,
  status: 'completed',
  departureDate: '2020-01-01T00:00:00.000Z',
  completedAt: '2020-01-04T01:00:00.000Z',
  tour: {
    id: TOUR_ID,
    duration: 2,
    attraction: ATTRACTION_ID,
  },
};

test('validateReviewInput mirrors the API length and rating rules', () => {
  const valid = validateReviewInput({
    review: '  A genuinely excellent experience.  ',
    rating: '5',
  });

  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value, {
    review: 'A genuinely excellent experience.',
    rating: 5,
  });

  assert.equal(
    validateReviewInput({ review: 'too short', rating: 4 }).valid,
    false
  );
  assert.equal(
    validateReviewInput({ review: 'A valid review text', rating: 5.5 }).valid,
    false
  );
  assert.equal(
    validateReviewInput({ review: 'A valid review text', rating: 4.25 }).valid,
    false
  );
});

test('validateReviewUpdate allows partial text or rating updates', () => {
  assert.equal(validateReviewUpdate({ rating: 4 }).valid, true);
  assert.equal(validateReviewUpdate({ review: 'A corrected review text' }).valid, true);

  const empty = validateReviewUpdate({});
  assert.equal(empty.valid, false);
  assert.match(empty.errors.form, /Nothing to update/);
});

test('validateReviewTarget requires an object id and target type', () => {
  assert.equal(
    validateReviewTarget({ targetType: 'tour', targetId: TOUR_ID }).valid,
    true
  );
  assert.equal(
    validateReviewTarget({ targetType: 'hotel', targetId: TOUR_ID }).valid,
    false
  );
  assert.equal(
    validateReviewTarget({ targetType: 'tour', targetId: 'not-an-id' }).valid,
    false
  );
});

test('activity completion requires completed status and the activity end date', () => {
  assert.equal(
    activityEndsAt(completedBooking).toISOString(),
    '2020-01-03T00:00:00.000Z'
  );

  const beforeCompletion = Date.parse('2020-01-03T23:59:59.000Z');
  const afterCompletion = Date.parse('2020-01-04T01:00:00.000Z');

  assert.equal(isCompletedActivity(completedBooking, beforeCompletion), false);
  assert.equal(isCompletedActivity(completedBooking, afterCompletion), true);
  assert.equal(
    isCompletedActivity(
      { ...completedBooking, status: 'confirmed', completedAt: null },
      afterCompletion
    ),
    false
  );
});

test('booking matching handles tours and their linked attractions', () => {
  assert.equal(bookingMatchesTarget(completedBooking, 'tour', TOUR_ID), true);
  assert.equal(
    bookingMatchesTarget(completedBooking, 'attraction', ATTRACTION_ID),
    true
  );
  assert.equal(
    bookingMatchesTarget(completedBooking, 'attraction', TOUR_ID),
    false
  );
});

test('assessReviewEligibility distinguishes booking states and activity completion', () => {
  const now = Date.parse('2020-01-05T00:00:00.000Z');

  assert.deepEqual(
    assessReviewEligibility([completedBooking], 'tour', TOUR_ID, now),
    { eligible: true, reason: null, booking: completedBooking }
  );

  const confirmed = {
    ...completedBooking,
    status: 'confirmed',
    completedAt: null,
  };
  assert.equal(
    assessReviewEligibility([confirmed], 'tour', TOUR_ID, now).reason,
    'BOOKING_NOT_COMPLETED'
  );

  const early = Date.parse('2020-01-02T00:00:00.000Z');
  assert.equal(
    assessReviewEligibility([completedBooking], 'tour', TOUR_ID, early).reason,
    'ACTIVITY_NOT_COMPLETED'
  );

  assert.equal(
    assessReviewEligibility([], 'tour', TOUR_ID, now).reason,
    'BOOKING_REQUIRED'
  );
});

test('review roles and display summaries stay consistent with the API matrix', () => {
  assert.equal(canAuthorReviews('user'), true);
  assert.equal(canAuthorReviews('guide'), true);
  assert.equal(canAuthorReviews('admin'), false);
  assert.equal(canManageReviews('guide'), false);
  assert.equal(canManageReviews('admin'), true);
  assert.equal(canModerateReviews('admin'), true);
  assert.equal(canModerateReviews('user'), false);
  assert.match(reviewEligibilityMessage('BOOKING_REQUIRED', 'tour'), /completed booking/);
});

test('review author lookup and summaries work on API-shaped reviews', () => {
  const reviews = [
    { id: 'r1', rating: 5, review: 'Excellent', user: { id: USER_ID } },
    { id: 'r2', rating: 4, review: 'Very good', user: { id: 'other-user' } },
  ];

  assert.equal(reviewAuthorId(reviews[0]), USER_ID);
  assert.equal(findReviewByAuthor(reviews, USER_ID)?.id, 'r1');
  assert.deepEqual(summarizeReviews(reviews), {
    ratingsAverage: 4.5,
    ratingsQuantity: 2,
  });
});
