import test from 'node:test';
import assert from 'node:assert/strict';

import {
  REVIEW_PAGE_SIZE,
  REVIEW_REPORT_PAGE_SIZE,
  formatReviewDateTime,
  getReportReview,
  getReportReviewId,
  getReviewReference,
  reportReporterName,
  reviewAuthorName,
  reviewReportActionLabel,
  reviewReportReasonLabel,
  reviewReportStatusLabel,
  reviewStatusLabel,
  reviewTargetLabel,
  reviewTargetPublicPath,
  reviewTargetType,
  truncateText,
  validateReviewDeleteReason,
  validateReviewListQuery,
  validateReviewModerationStatus,
  validateReviewReportDecision,
  validateReviewReportListQuery,
} from '../../lib/reviews.js';

const USER_ID = 'a'.repeat(24);
const TOUR_ID = 'b'.repeat(24);
const ATTRACTION_ID = 'c'.repeat(24);
const REPORT_ID = 'd'.repeat(24);

test('validateReviewListQuery applies defaults and accepts supported filters', () => {
  const defaults = validateReviewListQuery({});

  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    sortBy: '-createdAt',
    page: 1,
    limit: REVIEW_PAGE_SIZE,
  });

  const result = validateReviewListQuery({
    status: 'hidden',
    rating: '4',
    user: USER_ID,
    tour: TOUR_ID,
    sortBy: '-rating',
    page: '2',
    limit: '25',
  });

  assert.equal(result.valid, true);
  assert.equal(result.value.status, 'hidden');
  assert.equal(result.value.rating, 4);
  assert.equal(result.value.user, USER_ID);
  assert.equal(result.value.tour, TOUR_ID);
  assert.equal(result.value.sortBy, '-rating');
  assert.equal(result.value.page, 2);
  assert.equal(result.value.limit, 25);
});

test('validateReviewListQuery allows the all-status filter and repeated keys', () => {
  const result = validateReviewListQuery({
    status: ['all', 'hidden'],
    attraction: [ATTRACTION_ID],
  });

  assert.equal(result.valid, true);
  assert.equal(result.value.status, 'all');
  assert.equal(result.value.attraction, ATTRACTION_ID);
});

test('validateReviewListQuery rejects invalid filters', () => {
  assert.ok(validateReviewListQuery({ status: 'deleted' }).errors.status);
  assert.ok(validateReviewListQuery({ rating: '6' }).errors.rating);
  assert.ok(validateReviewListQuery({ rating: 'good' }).errors.rating);
  assert.ok(validateReviewListQuery({ user: 'nope' }).errors.user);
  assert.ok(validateReviewListQuery({ sortBy: 'reportedCount' }).errors.sortBy);
  assert.ok(validateReviewListQuery({ page: '0' }).errors.page);
  assert.ok(validateReviewListQuery({ limit: '51' }).errors.limit);
});

test('validateReviewReportListQuery applies defaults and validates filters', () => {
  const defaults = validateReviewReportListQuery({});
  assert.equal(defaults.valid, true);
  assert.deepEqual(defaults.value, {
    page: 1,
    limit: REVIEW_REPORT_PAGE_SIZE,
  });

  const result = validateReviewReportListQuery({
    status: 'pending',
    reason: 'spam',
    review: TOUR_ID,
    reporter: USER_ID,
    page: '3',
    limit: '20',
  });
  assert.equal(result.valid, true);
  assert.equal(result.value.status, 'pending');
  assert.equal(result.value.reason, 'spam');
  assert.equal(result.value.review, TOUR_ID);
  assert.equal(result.value.reporter, USER_ID);
  assert.equal(result.value.page, 3);
  assert.equal(result.value.limit, 20);

  assert.ok(validateReviewReportListQuery({ status: 'closed' }).errors.status);
  assert.ok(validateReviewReportListQuery({ reason: 'rude' }).errors.reason);
  assert.ok(validateReviewReportListQuery({ review: 'nope' }).errors.review);
  assert.ok(validateReviewReportListQuery({ page: '0' }).errors.page);
});

test('validateReviewModerationStatus accepts hidden/published with a bounded reason', () => {
  const hidden = validateReviewModerationStatus({
    status: 'hidden',
    reason: '  Policy violation  ',
  });
  assert.equal(hidden.valid, true);
  assert.deepEqual(hidden.value, {
    status: 'hidden',
    reason: 'Policy violation',
  });

  assert.equal(
    validateReviewModerationStatus({ status: 'flagged' }).valid,
    false
  );
  assert.ok(
    validateReviewModerationStatus({
      status: 'hidden',
      reason: 'x'.repeat(501),
    }).errors.reason
  );
});

test('validateReviewReportDecision applies API defaults', () => {
  const resolved = validateReviewReportDecision({ status: 'resolved' });
  assert.equal(resolved.valid, true);
  assert.deepEqual(resolved.value, {
    status: 'resolved',
    action: 'hide',
  });

  const dismissed = validateReviewReportDecision({
    status: 'dismissed',
    resolution: 'Not spam',
  });
  assert.equal(dismissed.valid, true);
  assert.deepEqual(dismissed.value, {
    status: 'dismissed',
    action: 'none',
    resolution: 'Not spam',
  });

  const explicit = validateReviewReportDecision({
    status: 'resolved',
    action: 'restore',
  });
  assert.equal(explicit.valid, true);
  assert.equal(explicit.value.action, 'restore');

  assert.equal(validateReviewReportDecision({ status: 'pending' }).valid, false);
  assert.ok(
    validateReviewReportDecision({ status: 'resolved', action: 'delete' })
      .errors.action
  );
  assert.ok(
    validateReviewReportDecision({
      status: 'resolved',
      resolution: 'x'.repeat(1001),
    }).errors.resolution
  );
});

test('validateReviewDeleteReason trims and caps the reason', () => {
  assert.deepEqual(validateReviewDeleteReason('  Duplicate  '), {
    valid: true,
    message: '',
    value: 'Duplicate',
  });

  assert.equal(validateReviewDeleteReason('x'.repeat(501)).valid, false);
});

test('review presentation helpers fall back gracefully', () => {
  const review = {
    id: '65f0aaaaaaaaaaaaaaaaaaaa',
    review: 'A very good experience',
    user: { id: USER_ID, username: 'Tendai' },
    tour: TOUR_ID,
    target: { type: 'tour', id: TOUR_ID, name: 'Victoria Falls', slug: 'victoria-falls' },
  };

  assert.equal(reviewStatusLabel('published'), 'Published');
  assert.equal(reviewStatusLabel('hidden'), 'Hidden');
  assert.equal(reviewReportStatusLabel('pending'), 'Pending');
  assert.equal(reviewReportReasonLabel('spam'), 'Spam');
  assert.equal(reviewReportActionLabel('hide'), 'Hide the review');
  assert.equal(reviewAuthorName(review), 'Tendai');
  assert.equal(reviewAuthorName({ authorSnapshot: { username: 'Snapshot' } }), 'Snapshot');
  assert.equal(reviewAuthorName({}), 'Deleted user');
  assert.equal(reviewTargetLabel(review), 'Victoria Falls');
  assert.equal(reviewTargetType(review), 'tour');
  assert.equal(reviewTargetPublicPath(review), '/tours/victoria-falls');
  assert.equal(reviewTargetLabel({ attraction: ATTRACTION_ID }), 'Attraction unavailable');
  assert.equal(reviewTargetPublicPath({ target: { type: 'attraction', slug: 'falls' } }), '/attractions/falls');
  assert.equal(getReviewReference(review), 'AAAAAAAA');
  assert.equal(truncateText('abcdefghij', 5), 'abcd…');
  assert.equal(truncateText('short', 10), 'short');
  assert.ok(formatReviewDateTime('2026-12-17T12:00:00.000Z'));

  const report = {
    id: REPORT_ID,
    review: { id: 'review-id', review: 'Text' },
    reporter: { id: USER_ID, username: 'Reporter', email: 'reporter@example.com' },
  };
  assert.equal(getReportReview(report).review, 'Text');
  assert.equal(getReportReviewId(report), 'review-id');
  assert.equal(reportReporterName(report), 'Reporter');
  assert.equal(reportReporterName({ reporter: USER_ID }), 'Unknown reporter');
  assert.equal(getReportReview({ review: 'review-id' }), null);
  assert.equal(getReportReviewId({ review: 'review-id' }), 'review-id');
});
