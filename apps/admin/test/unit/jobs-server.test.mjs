import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  JOBS_API,
  getAdminJob,
  listAdminJobs,
} from '../../lib/jobs-server.js';

const JOB_NAME = 'notifications:send';
const LOCK_ID = 'a'.repeat(24);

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

function envelope(data) {
  return { ok: true, data: { status: 'success', ...data } };
}

const RAW_JOB = {
  name: JOB_NAME,
  description: 'Send queued notifications',
  expectedIntervalSeconds: 60,
  status: 'stale',
  lastSuccessAt: '2026-12-21T09:00:00.000Z',
  lastErrorAt: null,
  lastError: null,
  nextExpectedAt: '2026-12-21T09:01:00.000Z',
  overdue: true,
  lock: null,
};

const RAW_LOCK = {
  _id: LOCK_ID,
  key: JOB_NAME,
  owner: 'worker-1',
  expiresAt: '2026-12-21T10:03:00.000Z',
  active: true,
  remainingMs: 30000,
  createdAt: '2026-12-21T10:02:00.000Z',
};

test('listAdminJobs validates status, maps the response and normalizes locks', async () => {
  const session = createSession((path) => {
    assert.equal(path, `${JOBS_API}?status=stale`);
    return envelope({
      checkedAt: '2026-12-21T10:02:30.000Z',
      summary: { healthy: '3', stale: 1, nonsense: 'x' },
      jobs: [RAW_JOB],
      locks: [RAW_LOCK],
    });
  });

  const result = await listAdminJobs(session, { status: 'stale' });

  assert.equal(result.jobs.length, 1);
  assert.equal(result.jobs[0].name, JOB_NAME);
  assert.equal(result.jobs[0].status, 'stale');
  assert.equal(result.locks[0].id, LOCK_ID);
  assert.deepEqual(result.summary, { healthy: 3, stale: 1 });
  assert.equal(result.checkedAt, '2026-12-21T10:02:30.000Z');
  assert.equal(session.calls.length, 1);
});

test('listAdminJobs omits the query when no status is filtered', async () => {
  const session = createSession((path) => {
    assert.equal(path, JOBS_API);
    return envelope({ checkedAt: 'x', summary: {}, jobs: [], locks: [] });
  });

  const result = await listAdminJobs(session, {});
  assert.deepEqual(result.jobs, []);
});

test('listAdminJobs rejects an invalid status before the API', async () => {
  const session = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => listAdminJobs(session, { status: 'done' }),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(session.calls.length, 0);
});

test('listAdminJobs rejects a malformed response', async () => {
  const session = createSession(() => envelope({ jobs: [] }));

  await assert.rejects(
    () => listAdminJobs(session, {}),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});

test('getAdminJob encodes the name and returns the job and its locks', async () => {
  const session = createSession((path) => {
    assert.equal(path, `${JOBS_API}/${encodeURIComponent(JOB_NAME)}`);
    return envelope({ checkedAt: 'x', job: RAW_JOB, locks: [RAW_LOCK] });
  });

  const result = await getAdminJob(session, JOB_NAME);

  assert.equal(result.job.name, JOB_NAME);
  assert.equal(result.locks[0].id, LOCK_ID);
});

test('getAdminJob rejects invalid names and malformed responses', async () => {
  const invalid = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => getAdminJob(invalid, ''),
    (error) => error instanceof AdminBffError && error.status === 400
  );
  assert.equal(invalid.calls.length, 0);

  const malformed = createSession(() => envelope({ job: RAW_JOB }));
  await assert.rejects(
    () => getAdminJob(malformed, JOB_NAME),
    (error) => error instanceof AdminBffError && error.status === 502
  );
});
