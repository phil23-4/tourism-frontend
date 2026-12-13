import test from 'node:test';
import assert from 'node:assert/strict';

const previousNodeEnv = process.env.NODE_ENV;
process.env.NODE_ENV = 'test';

const { captureException, reportWebVitals } = await import('../../lib/monitoring.js');

test('captureException builds a structured payload without throwing', () => {
  const payload = captureException(new Error('boom'), { route: '/api/test' });

  assert.equal(payload.level, 'error');
  assert.equal(payload.message, 'boom');
  assert.equal(payload.name, 'Error');
  assert.equal(payload.route, '/api/test');
  assert.ok(payload.timestamp);
  assert.ok(payload.stack);
});

test('captureException accepts non-Error values', () => {
  const payload = captureException('something odd');
  assert.equal(payload.message, 'something odd');
  assert.equal(payload.name, 'Error');
});

test('reportWebVitals returns a serialisable metric', () => {
  const payload = reportWebVitals({
    name: 'LCP',
    value: 1234.5,
    id: 'v1',
    rating: 'good',
  });

  assert.equal(payload.type, 'web-vital');
  assert.equal(payload.name, 'LCP');
  assert.equal(payload.value, 1234.5);
});

test('reportWebVitals ignores junk input', () => {
  assert.equal(reportWebVitals(null), null);
  assert.equal(reportWebVitals('nope'), null);
});

test.after(() => {
  process.env.NODE_ENV = previousNodeEnv;
});
