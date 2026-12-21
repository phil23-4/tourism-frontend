import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isJobName,
  jobIntervalText,
  jobRemainingText,
  jobStatusLabel,
  jobStatusTone,
  validateJobsListQuery,
} from '../../lib/jobs.js';

test('job labels, tones and duration formatting cover health states', () => {
  assert.equal(jobStatusLabel('stale'), 'Stale');
  assert.equal(jobStatusLabel('never_run'), 'Never run');
  assert.equal(jobStatusTone('healthy'), 'positive');
  assert.equal(jobStatusTone('degraded'), 'danger');
  assert.equal(jobIntervalText(60), '1m');
  assert.equal(jobIntervalText(900), '15m');
  assert.equal(jobIntervalText(86400), '1d');
  assert.equal(jobIntervalText(45), '45s');
  assert.equal(jobIntervalText(null), '—');
  assert.equal(jobRemainingText(0), 'expired');
  assert.equal(jobRemainingText(1000), '1s');
  assert.equal(jobRemainingText(90000), '2m');
});

test('validateJobsListQuery accepts known statuses only', () => {
  assert.deepEqual(validateJobsListQuery({}).value, {});
  assert.equal(validateJobsListQuery({ status: ' stale ' }).value.status, 'stale');
  assert.ok(validateJobsListQuery({ status: 'done' }).errors.status);
  assert.deepEqual(validateJobsListQuery({ status: ['running', 'stale'] }).value, {
    status: 'running',
  });
});

test('isJobName enforces the API length bounds', () => {
  assert.equal(isJobName('notifications:send'), true);
  assert.equal(isJobName(''), false);
  assert.equal(isJobName('x'.repeat(101)), false);
  assert.equal(isJobName(null), false);
});
