import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INTEGRITY_REPORT_LIMIT,
  buildIntegrityQuery,
  formatIntegrityIssueValue,
  integrityCheckLabel,
  validateIntegrityQuery,
} from '../../lib/accounting-integrity.js';

test('integrity query validation applies defaults and accepts the API filters', () => {
  assert.deepEqual(validateIntegrityQuery({}), {
    valid: true,
    errors: {},
    value: { limit: INTEGRITY_REPORT_LIMIT },
  });

  const usd = validateIntegrityQuery({ currency: ' usd ', limit: '25' });
  assert.equal(usd.valid, true);
  assert.deepEqual(usd.value, { currency: 'USD', limit: 25 });

  assert.equal(validateIntegrityQuery({ currency: 'GBP' }).valid, false);
  assert.equal(validateIntegrityQuery({ limit: '0' }).valid, false);
  assert.equal(validateIntegrityQuery({ limit: '101' }).valid, false);
  assert.equal(validateIntegrityQuery({ limit: '1.5' }).valid, false);
});

test('integrity query construction omits empty filters', () => {
  assert.equal(buildIntegrityQuery({}), '');
  assert.equal(
    buildIntegrityQuery({ currency: 'ZiG', limit: 25 }),
    '?currency=ZiG&limit=25'
  );
});

test('integrity presentation helpers cover labels and issue values', () => {
  assert.equal(integrityCheckLabel('paymentTotals'), 'Payment totals');
  assert.equal(integrityCheckLabel('customCheck'), 'customCheck');
  assert.equal(integrityCheckLabel(''), 'Integrity check');
  assert.equal(formatIntegrityIssueValue(null), '—');
  assert.equal(formatIntegrityIssueValue(1200), '1200');
  assert.equal(formatIntegrityIssueValue('USD'), 'USD');
  assert.equal(formatIntegrityIssueValue({ expected: 1 }), '{"expected":1}');
});
