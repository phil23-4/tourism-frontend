// Review validation and booking-eligibility rules.
//
// The API's single-review-per-target indexes are the final authority. These
// helpers mirror its length/rating rules, and add the product rule that a
// review can only be written after a completed booking and once the booked
// activity has actually ended.

import { normalizeText } from './validation.js';

export const REVIEW_TARGET_TYPES = Object.freeze(['tour', 'attraction']);
export const REVIEW_MIN_LENGTH = 10;
export const REVIEW_MAX_LENGTH = 500;
export const REVIEW_MAX_RATING = 5;

export const REVIEW_TARGET_LABELS = Object.freeze({
  tour: 'Tour',
  attraction: 'Attraction',
});

export const REVIEW_AUTHOR_ROLES = Object.freeze(['user', 'guide', 'leadGuide']);
export const REVIEW_MANAGE_ROLES = Object.freeze(['user', 'admin']);
export const REVIEW_MODERATE_ROLES = Object.freeze(['admin']);

const DAY_MS = 24 * 60 * 60 * 1000;
const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

export function isReviewTargetType(value) {
  return REVIEW_TARGET_TYPES.includes(value);
}

export function isObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

export function getId(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;

  if (typeof value === 'object') {
    if (typeof value.id === 'string') return value.id;
    if (typeof value._id === 'string') return value._id;
  }

  return null;
}

export function reviewAuthorId(review) {
  return getId(review?.user);
}

export function reviewTargetId(review) {
  if (review?.tour) return getId(review.tour);
  if (review?.attraction) return getId(review.attraction);
  return null;
}

export function reviewTargetType(review) {
  if (review?.tour) return 'tour';
  if (review?.attraction) return 'attraction';
  return null;
}

export function canAuthorReviews(role) {
  return REVIEW_AUTHOR_ROLES.includes(role);
}

export function canManageReviews(role) {
  return REVIEW_MANAGE_ROLES.includes(role);
}

export function canModerateReviews(role) {
  return REVIEW_MODERATE_ROLES.includes(role);
}

function validateReviewText(input, errors, value) {
  const review = normalizeText(input.review);

  if (!review) {
    errors.review = 'Write your review';
  } else if (review.length < REVIEW_MIN_LENGTH) {
    errors.review = `Review must be at least ${REVIEW_MIN_LENGTH} characters`;
  } else if (review.length > REVIEW_MAX_LENGTH) {
    errors.review = `Review must be ${REVIEW_MAX_LENGTH} characters or fewer`;
  } else {
    value.review = review;
  }
}

function validateReviewRating(input, errors, value) {
  const raw = input.rating;
  const rating = Number(raw);

  if (raw === '' || raw === null || raw === undefined || !Number.isFinite(rating)) {
    errors.rating = 'Choose a rating from 1 to 5';
    return;
  }

  if (rating < 1 || rating > REVIEW_MAX_RATING) {
    errors.rating = 'Choose a rating from 1 to 5';
    return;
  }

  // Mirror the API's one-decimal precision rule.
  if (Math.abs(rating * 10 - Math.round(rating * 10)) > 1e-9) {
    errors.rating = 'Ratings can use at most one decimal place';
    return;
  }

  value.rating = rating;
}

export function validateReviewInput(input = {}) {
  const errors = {};
  const value = {};

  validateReviewText(input, errors, value);
  validateReviewRating(input, errors, value);

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

export function validateReviewUpdate(input = {}) {
  const errors = {};
  const value = {};
  const hasReview = Object.prototype.hasOwnProperty.call(input, 'review');
  const hasRating = Object.prototype.hasOwnProperty.call(input, 'rating');

  if (!hasReview && !hasRating) {
    errors.form = 'Nothing to update';
  }

  if (hasReview) validateReviewText(input, errors, value);
  if (hasRating) validateReviewRating(input, errors, value);

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

export function validateReviewTarget({ targetType, targetId } = {}) {
  const errors = {};
  const value = {};

  if (!isReviewTargetType(targetType)) {
    errors.targetType = 'Choose a tour or attraction to review';
  } else {
    value.targetType = targetType;
  }

  if (!isObjectId(targetId)) {
    errors.targetId = 'Choose a tour or attraction to review';
  } else {
    value.targetId = targetId;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

export function reviewTargetApiPath(targetType, targetId) {
  if (targetType === 'tour') return `/v1/tours/${targetId}`;
  if (targetType === 'attraction') return `/v1/attractions/${targetId}`;
  return null;
}

export function bookingTourId(booking) {
  return getId(booking?.tour);
}

export function bookingAttractionId(booking) {
  const tour = booking?.tour;
  if (!tour || typeof tour !== 'object') return null;
  return getId(tour.attraction);
}

export function bookingMatchesTarget(booking, targetType, targetId) {
  if (targetType === 'tour') {
    return bookingTourId(booking) === targetId;
  }

  if (targetType === 'attraction') {
    return bookingAttractionId(booking) === targetId;
  }

  return false;
}

// `departureDate` is the start of the activity and `tour.duration` is the
// number of days. Completion is the end of the final day (UTC, matching the
// API's date-only bookings).
export function activityEndsAt(booking) {
  const departure = new Date(booking?.departureDate);

  if (Number.isNaN(departure.getTime())) return null;

  const rawDuration = Number(booking?.tour?.duration);
  const durationDays =
    Number.isFinite(rawDuration) && rawDuration > 0 ? Math.ceil(rawDuration) : 1;

  return new Date(departure.getTime() + durationDays * DAY_MS);
}

export function isCompletedActivity(booking, now = Date.now()) {
  if (!booking || booking.status !== 'completed') return false;

  const completedAt = new Date(booking.completedAt);

  if (Number.isNaN(completedAt.getTime()) || completedAt.getTime() > now) {
    return false;
  }

  const endsAt = activityEndsAt(booking);
  return Boolean(endsAt) && endsAt.getTime() <= now;
}

export function assessReviewEligibility(
  bookings = [],
  targetType,
  targetId,
  now = Date.now()
) {
  const relevant = bookings.filter((booking) =>
    bookingMatchesTarget(booking, targetType, targetId)
  );

  const completed = relevant.filter((booking) => booking.status === 'completed');
  const eligibleBooking = completed.find((booking) =>
    isCompletedActivity(booking, now)
  );

  if (eligibleBooking) {
    return { eligible: true, reason: null, booking: eligibleBooking };
  }

  if (completed.length > 0) {
    return { eligible: false, reason: 'ACTIVITY_NOT_COMPLETED', booking: null };
  }

  if (relevant.some((booking) => ['pending', 'confirmed'].includes(booking.status))) {
    return { eligible: false, reason: 'BOOKING_NOT_COMPLETED', booking: null };
  }

  return { eligible: false, reason: 'BOOKING_REQUIRED', booking: null };
}

export function findReviewByAuthor(reviews = [], userId) {
  if (!userId) return null;
  return reviews.find((review) => reviewAuthorId(review) === userId) || null;
}

export function reviewEligibilityMessage(reason, targetType = 'tour') {
  const target = targetType === 'attraction' ? 'attraction' : 'tour';

  if (reason === 'BOOKING_NOT_COMPLETED') {
    return `Your booking needs to be completed before you can review this ${target}.`;
  }

  if (reason === 'ACTIVITY_NOT_COMPLETED') {
    return `Your ${target} has not finished yet. You can leave a review once the activity is complete.`;
  }

  return `Reviews are open to travellers with a completed booking for this ${target}.`;
}

export function summarizeReviews(reviews = []) {
  const ratings = reviews
    .map((review) => Number(review?.rating))
    .filter((rating) => Number.isFinite(rating));

  if (ratings.length === 0) {
    return { ratingsAverage: 0, ratingsQuantity: 0 };
  }

  const total = ratings.reduce((sum, rating) => sum + rating, 0);
  return {
    ratingsAverage: Math.round((total / ratings.length) * 10) / 10,
    ratingsQuantity: ratings.length,
  };
}
