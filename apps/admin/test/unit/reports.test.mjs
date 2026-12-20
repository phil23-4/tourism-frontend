import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_TIMEZONE,
  RELATIVE_RANGES,
  REPORT_CAPABILITIES,
  REPORT_KEYS,
  REPORT_KEY_LABELS,
  REPORT_VIEW_NAME_MAX,
  buildReportQueryString,
  buildReportViewListQuery,
  defaultReportControls,
  describeReportDefaults,
  formatRatePercent,
  formatReportNumber,
  isAdminObjectId,
  isReportKey,
  isReportViewId,
  isValidReportTimezone,
  normalizeReportCatalogue,
  normalizeReportViewName,
  reportCapabilities,
  reportErrorMessage,
  reportLabel,
  reportParametersFromControls,
  summarizeReportParameters,
  validateReportParameters,
  validateReportViewCreateInput,
  validateReportViewName,
  validateReportViewUpdateInput,
} from '../../lib/reports.js';

test('report metadata and capabilities mirror the API registry', () => {
  assert.deepEqual([...REPORT_KEYS], [
    'analytics.revenue',
    'analytics.top-tours',
    'analytics.top-destinations',
    'analytics.conversion',
    'analytics.cancellations',
    'analytics.guide-earnings',
    'ledger.summary',
  ]);
  assert.deepEqual([...RELATIVE_RANGES], ['7d', '30d', '90d', '180d', '365d']);
  assert.equal(DEFAULT_TIMEZONE, 'Africa/Harare');
  assert.equal(REPORT_VIEW_NAME_MAX, 100);
  assert.equal(REPORT_KEY_LABELS['ledger.summary'], 'Ledger movement summary');

  assert.equal(REPORT_CAPABILITIES['analytics.revenue'].currency, true);
  assert.equal(REPORT_CAPABILITIES['analytics.revenue'].granularity, true);
  assert.equal(REPORT_CAPABILITIES['analytics.revenue'].limit, null);
  assert.equal(REPORT_CAPABILITIES['analytics.top-tours'].granularity, false);
  assert.equal(REPORT_CAPABILITIES['analytics.top-tours'].limit.max, 50);
  assert.equal(REPORT_CAPABILITIES['analytics.top-destinations'].limit.max, 50);
  assert.equal(REPORT_CAPABILITIES['analytics.guide-earnings'].limit.max, 500);
  assert.equal(REPORT_CAPABILITIES['analytics.conversion'].currency, false);
  assert.equal(REPORT_CAPABILITIES['analytics.cancellations'].currency, true);
  assert.equal(REPORT_CAPABILITIES['ledger.summary'].granularity, true);

  const unknown = reportCapabilities('something.unknown');
  assert.equal(unknown.currency, false);
  assert.equal(unknown.granularity, false);
  assert.equal(unknown.limit, null);

  assert.equal(reportLabel('analytics.revenue'), 'Revenue over time');
  assert.equal(reportLabel('x', 'Fallback label'), 'Fallback label');
  assert.equal(reportLabel('x'), 'x');
  assert.equal(reportLabel(null), 'Report');
});

test('report keys and view ids accept only safe shapes', () => {
  assert.equal(isReportKey('analytics.revenue'), true);
  assert.equal(isReportKey('ledger.summary'), true);
  assert.equal(isReportKey('analytics.top-tours'), true);
  assert.equal(isReportKey('bad key'), false);
  assert.equal(isReportKey('../reports'), false);
  assert.equal(isReportKey('Analytics.Revenue'), false);
  assert.equal(isReportKey(''), false);
  assert.equal(isReportKey('a'.repeat(101)), false);

  assert.equal(isReportViewId('a'.repeat(24)), true);
  assert.equal(isReportViewId('A'.repeat(24)), true);
  assert.equal(isReportViewId('a'.repeat(23)), false);
  assert.equal(isReportViewId('g'.repeat(24)), false);
  assert.equal(isAdminObjectId('0123456789abcdef01234567'), true);
});

test('validateReportParameters accepts relative and absolute ranges', () => {
  const relative = validateReportParameters(
    { relativeRange: '30d', timezone: 'Africa/Harare' },
    { reportKey: 'analytics.revenue' }
  );
  assert.equal(relative.valid, true);
  assert.deepEqual(relative.value, {
    relativeRange: '30d',
    timezone: 'Africa/Harare',
  });

  const absolute = validateReportParameters(
    { from: '2026-01-01', to: '2026-01-31', timezone: 'UTC' }
  );
  assert.equal(absolute.valid, true);
  assert.deepEqual(absolute.value, {
    from: '2026-01-01',
    to: '2026-01-31',
    timezone: 'UTC',
  });

  const timestamps = validateReportParameters({
    from: '2026-01-01T00:00:00.000Z',
    to: '2026-02-01T00:00:00.000Z',
  });
  assert.equal(timestamps.valid, true);

  const empty = validateReportParameters({});
  assert.equal(empty.valid, true);
  assert.deepEqual(empty.value, {});

  const partial = validateReportParameters({ to: '2026-01-31' });
  assert.equal(partial.valid, true);
  assert.deepEqual(partial.value, { to: '2026-01-31' });
});

test('validateReportParameters rejects invalid ranges, dates and enums', () => {
  const unknownRange = validateReportParameters({ relativeRange: '14d' });
  assert.equal(unknownRange.valid, false);
  assert.ok(unknownRange.errors.relativeRange);

  const conflict = validateReportParameters({
    relativeRange: '30d',
    from: '2026-01-01',
  });
  assert.equal(conflict.valid, false);
  assert.match(conflict.errors.relativeRange, /not both/i);

  const reversed = validateReportParameters({
    from: '2026-12-31',
    to: '2026-12-01',
  });
  assert.equal(reversed.valid, false);
  assert.ok(reversed.errors.to);

  const equal = validateReportParameters({
    from: '2026-01-01',
    to: '2026-01-01',
  });
  assert.equal(equal.valid, false);
  assert.ok(equal.errors.to);

  const impossible = validateReportParameters({ from: '2026-02-30' });
  assert.equal(impossible.valid, false);
  assert.ok(impossible.errors.from);

  const tooLong = validateReportParameters({
    from: '2020-01-01',
    to: '2035-01-01',
  });
  assert.equal(tooLong.valid, false);
  assert.match(tooLong.errors.to, /3660/);

  assert.equal(isValidReportTimezone('Africa/Harare'), true);
  assert.equal(isValidReportTimezone('UTC'), true);
  assert.equal(isValidReportTimezone('Mars/Olympus'), false);
  assert.equal(isValidReportTimezone(''), false);

  assert.ok(
    validateReportParameters({ timezone: 'Mars/Olympus' }).errors.timezone
  );
  assert.ok(validateReportParameters({ currency: 'EUR' }).errors.currency);
  assert.ok(validateReportParameters({ granularity: 'hour' }).errors.granularity);
  assert.ok(validateReportParameters({ limit: '1.5' }).errors.limit);
  assert.ok(validateReportParameters({ limit: '0' }).errors.limit);
});

test('validateReportParameters honours per-report capabilities and bounds', () => {
  const conversionCurrency = validateReportParameters(
    { currency: 'USD' },
    { reportKey: 'analytics.conversion' }
  );
  assert.equal(conversionCurrency.valid, false);
  assert.match(conversionCurrency.errors.currency, /does not support/i);

  const toursGranularity = validateReportParameters(
    { granularity: 'week' },
    { reportKey: 'analytics.top-tours' }
  );
  assert.equal(toursGranularity.valid, false);
  assert.ok(toursGranularity.errors.granularity);

  const revenueLimit = validateReportParameters(
    { limit: '10' },
    { reportKey: 'analytics.revenue' }
  );
  assert.equal(revenueLimit.valid, false);
  assert.ok(revenueLimit.errors.limit);

  const toursLimit = validateReportParameters(
    { limit: '50' },
    { reportKey: 'analytics.top-tours' }
  );
  assert.equal(toursLimit.valid, true);
  assert.equal(toursLimit.value.limit, 50);

  assert.ok(
    validateReportParameters(
      { limit: '51' },
      { reportKey: 'analytics.top-tours' }
    ).errors.limit
  );
  assert.ok(
    validateReportParameters(
      { limit: '0' },
      { reportKey: 'analytics.top-tours' }
    ).errors.limit
  );

  const guideLimit = validateReportParameters(
    { limit: 500 },
    { reportKey: 'analytics.guide-earnings' }
  );
  assert.equal(guideLimit.valid, true);
  assert.equal(guideLimit.value.limit, 500);
  assert.ok(
    validateReportParameters(
      { limit: 501 },
      { reportKey: 'analytics.guide-earnings' }
    ).errors.limit
  );

  const currencyOk = validateReportParameters(
    { currency: 'ZiG', limit: '12' },
    { reportKey: 'analytics.top-destinations' }
  );
  assert.equal(currencyOk.valid, true);
  assert.equal(currencyOk.value.currency, 'ZiG');
  assert.equal(currencyOk.value.limit, 12);
});

test('validateReportParameters strips unknown and empty values', () => {
  const validation = validateReportParameters(
    {
      relativeRange: '90d',
      timezone: 'UTC',
      currency: '',
      granularity: '',
      limit: '',
      from: '',
      to: '',
      unknown: 'ignored',
      page: '99',
    },
    { reportKey: 'ledger.summary' }
  );

  assert.equal(validation.valid, true);
  assert.deepEqual(validation.value, {
    relativeRange: '90d',
    timezone: 'UTC',
  });
  assert.deepEqual(Object.keys(validation.errors), []);

  const optionString = validateReportParameters(
    { relativeRange: '7d' },
    'analytics.revenue'
  );
  assert.equal(optionString.valid, true);
  assert.equal(optionString.value.relativeRange, '7d');
});

test('buildReportQueryString forwards only allowed parameters in a stable order', () => {
  assert.equal(
    buildReportQueryString({
      timezone: 'Africa/Harare',
      relativeRange: '30d',
      from: '',
      to: null,
      limit: 10,
      unknown: 'ignored',
    }),
    'relativeRange=30d&timezone=Africa%2FHarare&limit=10'
  );

  assert.equal(
    buildReportQueryString({
      from: '2026-01-01',
      to: '2026-01-31',
      timezone: 'UTC',
      currency: 'USD',
      granularity: 'week',
    }),
    'from=2026-01-01&to=2026-01-31&timezone=UTC&currency=USD&granularity=week'
  );

  assert.equal(buildReportQueryString({}), '');
  assert.equal(buildReportQueryString(null), '');

  assert.equal(
    buildReportViewListQuery('analytics.revenue'),
    'reportKey=analytics.revenue'
  );
  assert.equal(buildReportViewListQuery(''), '');
  assert.equal(buildReportViewListQuery(undefined), '');
});

test('label and format helpers produce operator-friendly text', () => {
  assert.equal(formatRatePercent(0.1234), '12.34%');
  assert.equal(formatRatePercent(0.5), '50%');
  assert.equal(formatRatePercent(0), '0%');
  assert.equal(formatRatePercent(1), '100%');
  assert.equal(formatRatePercent(null), '—');
  assert.equal(formatRatePercent('nope'), '—');

  assert.equal(formatReportNumber(12345), '12,345');
  assert.equal(formatReportNumber('7'), '7');
  assert.equal(formatReportNumber(undefined), '—');

  assert.equal(
    describeReportDefaults({
      defaults: {
        relativeRange: '30d',
        timezone: 'Africa/Harare',
        granularity: 'day',
      },
    }),
    '30d · Africa/Harare · daily'
  );
  assert.equal(
    describeReportDefaults({
      defaults: {
        relativeRange: '30d',
        timezone: 'Africa/Harare',
        limit: 10,
      },
    }),
    '30d · Africa/Harare · limit 10'
  );

  assert.equal(
    summarizeReportParameters({
      relativeRange: '30d',
      timezone: 'Africa/Harare',
    }),
    'Last 30 days · Africa/Harare'
  );
  assert.equal(
    summarizeReportParameters({
      from: '2026-01-01T00:00:00.000Z',
      to: '2026-01-31T00:00:00.000Z',
      timezone: 'UTC',
      granularity: 'week',
      currency: 'USD',
      limit: 25,
    }),
    'Jan 1, 2026 – Jan 31, 2026 · UTC · Weekly · USD · Limit 25'
  );
  assert.equal(summarizeReportParameters({}), 'Server default parameters');
});

test('report error copy maps the known error codes', () => {
  const codes = [
    'REPORT_VIEW_STALE',
    'REPORT_VIEW_NAME_TAKEN',
    'REPORT_VIEW_DEFAULT_CONFLICT',
    'REPORT_VIEW_LIMIT',
    'REPORT_NOT_FOUND',
    'REPORT_VIEW_NOT_FOUND',
    'INVALID_REPORT_PARAMETERS',
    'PERMISSION_DENIED',
  ];

  for (const code of codes) {
    const message = reportErrorMessage(code);
    assert.equal(typeof message, 'string');
    assert.ok(message.length > 10, `${code} should have friendly copy`);
  }

  assert.match(reportErrorMessage('REPORT_VIEW_STALE'), /older report/i);
  assert.match(reportErrorMessage('REPORT_VIEW_NAME_TAKEN'), /name/i);
  assert.match(reportErrorMessage('PERMISSION_DENIED'), /permission/i);
  assert.equal(
    reportErrorMessage('SOMETHING_ELSE', 'Server said no.'),
    'Server said no.'
  );
  assert.match(reportErrorMessage('SOMETHING_ELSE'), /could not complete/i);
});

test('saved view name and input validation match the API rules', () => {
  assert.equal(normalizeReportViewName('  Monthly   review  '), 'Monthly review');

  const empty = validateReportViewName('   ');
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.name);
  assert.equal(empty.value, '');

  const tooLong = validateReportViewName('n'.repeat(101));
  assert.equal(tooLong.valid, false);
  assert.match(tooLong.error, /100/);

  const ok = validateReportViewName('  Monthly   review  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.value, 'Monthly review');

  const create = validateReportViewCreateInput({
    reportKey: 'analytics.revenue',
    name: '  Monthly   review ',
  });
  assert.equal(create.valid, true);
  assert.deepEqual(create.value, {
    reportKey: 'analytics.revenue',
    name: 'Monthly review',
    isDefault: false,
    parameters: {},
  });

  const withParams = validateReportViewCreateInput({
    reportKey: 'ledger.summary',
    name: 'Ledger month',
    parameters: { relativeRange: '90d', timezone: 'UTC', granularity: 'month' },
    isDefault: true,
  });
  assert.equal(withParams.valid, true);
  assert.equal(withParams.value.isDefault, true);
  assert.deepEqual(withParams.value.parameters, {
    relativeRange: '90d',
    timezone: 'UTC',
    granularity: 'month',
  });

  const missingName = validateReportViewCreateInput({
    reportKey: 'analytics.revenue',
  });
  assert.equal(missingName.valid, false);
  assert.ok(missingName.errors.name);

  const unknownReport = validateReportViewCreateInput({
    reportKey: 'unknown.report',
    name: 'Nope',
  });
  assert.equal(unknownReport.valid, false);
  assert.ok(unknownReport.errors.reportKey);

  const badParams = validateReportViewCreateInput({
    reportKey: 'analytics.conversion',
    name: 'Conversion',
    parameters: { currency: 'USD' },
  });
  assert.equal(badParams.valid, false);
  assert.ok(badParams.errors.parameters);
  assert.ok(badParams.parameterErrors.currency);

  const badDefault = validateReportViewCreateInput({
    reportKey: 'analytics.revenue',
    name: 'Monthly',
    isDefault: 'yes',
  });
  assert.equal(badDefault.valid, false);
  assert.ok(badDefault.errors.isDefault);

  const emptyUpdate = validateReportViewUpdateInput({});
  assert.equal(emptyUpdate.valid, false);
  assert.ok(emptyUpdate.errors.form);

  const nameOnly = validateReportViewUpdateInput({ name: '  New name ' });
  assert.equal(nameOnly.valid, true);
  assert.deepEqual(nameOnly.value, { name: 'New name' });

  const defaultOnly = validateReportViewUpdateInput({ isDefault: false });
  assert.equal(defaultOnly.valid, true);
  assert.deepEqual(defaultOnly.value, { isDefault: false });

  const invalidDefault = validateReportViewUpdateInput({ isDefault: 'no' });
  assert.equal(invalidDefault.valid, false);
  assert.ok(invalidDefault.errors.isDefault);

  const conversionCurrency = validateReportViewUpdateInput(
    { parameters: { currency: 'USD' } },
    { reportKey: 'analytics.conversion' }
  );
  assert.equal(conversionCurrency.valid, false);
  assert.ok(conversionCurrency.errors.parameters);

  const validParams = validateReportViewUpdateInput(
    { parameters: { relativeRange: '30d', timezone: 'UTC' } },
    { reportKey: 'analytics.conversion' }
  );
  assert.equal(validParams.valid, true);
  assert.deepEqual(validParams.value.parameters, {
    relativeRange: '30d',
    timezone: 'UTC',
  });
});

test('control defaults and control-to-parameter helpers respect capabilities', () => {
  const revenue = defaultReportControls({
    key: 'analytics.revenue',
    timezone: 'Africa/Harare',
    defaults: { relativeRange: '30d', timezone: 'Africa/Harare', granularity: 'day' },
  });
  assert.deepEqual(revenue, {
    mode: 'relative',
    relativeRange: '30d',
    from: '',
    to: '',
    timezone: 'Africa/Harare',
    currency: '',
    granularity: 'day',
    limit: '',
  });

  const tours = defaultReportControls({
    key: 'analytics.top-tours',
    timezone: 'Africa/Harare',
    defaults: { relativeRange: '30d', timezone: 'Africa/Harare', limit: 10 },
  });
  assert.equal(tours.granularity, '');
  assert.equal(tours.limit, '10');
  assert.equal(tours.relativeRange, '30d');

  const guide = defaultReportControls({
    key: 'analytics.guide-earnings',
    defaults: { relativeRange: '30d', timezone: 'Africa/Harare', limit: 100 },
  });
  assert.equal(guide.limit, '100');

  assert.deepEqual(
    reportParametersFromControls(revenue, 'analytics.revenue'),
    {
      relativeRange: '30d',
      timezone: 'Africa/Harare',
      granularity: 'day',
    }
  );

  const absolute = reportParametersFromControls(
    {
      mode: 'absolute',
      relativeRange: '30d',
      from: '2026-01-01',
      to: '2026-01-31',
      timezone: 'UTC',
      currency: 'USD',
      granularity: 'month',
      limit: '',
    },
    'analytics.revenue'
  );
  assert.deepEqual(absolute, {
    from: '2026-01-01',
    to: '2026-01-31',
    timezone: 'UTC',
    currency: 'USD',
    granularity: 'month',
  });
  assert.equal(
    validateReportParameters(absolute, { reportKey: 'analytics.revenue' }).valid,
    true
  );

  const toursWithExtras = reportParametersFromControls(
    {
      mode: 'relative',
      relativeRange: '7d',
      timezone: 'UTC',
      currency: 'ZiG',
      granularity: 'week',
      limit: '25',
    },
    'analytics.top-tours'
  );
  assert.deepEqual(toursWithExtras, {
    relativeRange: '7d',
    timezone: 'UTC',
    currency: 'ZiG',
    limit: '25',
  });

  const conversion = reportParametersFromControls(
    {
      mode: 'relative',
      relativeRange: '30d',
      timezone: 'UTC',
      currency: 'USD',
      granularity: 'day',
      limit: '10',
    },
    'analytics.conversion'
  );
  assert.deepEqual(conversion, {
    relativeRange: '30d',
    timezone: 'UTC',
  });
});

test('normalizeReportCatalogue filters invalid reports and fills fallbacks', () => {
  const reports = normalizeReportCatalogue([
    { key: 'analytics.revenue', version: 2, label: 'Server label' },
    { key: 'analytics.revenue', version: 1 },
    { key: 'Bad Key' },
    null,
    { key: 'ledger.summary', defaults: null },
  ]);

  assert.equal(reports.length, 2);
  assert.equal(reports[0].key, 'analytics.revenue');
  assert.equal(reports[0].label, 'Server label');
  assert.equal(reports[0].version, 2);
  assert.equal(reports[0].timezone, DEFAULT_TIMEZONE);
  assert.deepEqual(reports[0].defaults, {});
  assert.equal(reports[1].key, 'ledger.summary');
  assert.equal(reports[1].label, 'Ledger movement summary');
  assert.equal(reports[1].version, 1);
  assert.equal(normalizeReportCatalogue(null).length, 0);
});
