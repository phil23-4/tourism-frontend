import test from 'node:test';
import assert from 'node:assert/strict';

import { AdminBffError } from '../../lib/admin-bff.js';
import {
  createAdminReportView,
  deleteAdminReportView,
  getAdminReportView,
  listAdminReportViews,
  listAdminReports,
  runAdminReport,
  runAdminReportView,
  updateAdminReportView,
} from '../../lib/reports-server.js';

const VIEW_ID = 'a'.repeat(24);

const REPORT = {
  key: 'analytics.revenue',
  version: 1,
  parameters: {
    from: '2026-01-01T00:00:00.000Z',
    to: '2026-01-31T00:00:00.000Z',
    timezone: 'Africa/Harare',
    granularity: 'day',
  },
  data: { currencies: [] },
};

const VIEW = {
  id: VIEW_ID,
  owner: 'b'.repeat(24),
  reportKey: 'analytics.revenue',
  name: 'Monthly revenue',
  nameKey: 'monthly revenue',
  parameters: { relativeRange: '30d', timezone: 'Africa/Harare' },
  definitionVersion: 1,
  isDefault: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  stale: false,
};

function createSession(handler) {
  const calls = [];

  return {
    calls,
    async request(path, options) {
      calls.push({ path, options });
      return handler(path, options, calls.length);
    },
  };
}

function ok(data) {
  return { ok: true, data };
}

function upstreamError(message, status, errorCode) {
  return Object.assign(new Error(message), { status, errorCode });
}

function isUuid(value) {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

test('listAdminReports unwraps the catalogue envelope and rejects bad shapes', async () => {
  const session = createSession((path) => {
    assert.equal(path, '/v1/admin/reports');
    return ok({
      status: 'success',
      reports: [{ key: 'analytics.revenue', label: 'Revenue over time' }],
    });
  });

  const reports = await listAdminReports(session);
  assert.equal(reports.length, 1);
  assert.equal(reports[0].key, 'analytics.revenue');
  assert.equal(session.calls.length, 1);

  await assert.rejects(
    () =>
      listAdminReports(
        createSession(() => ok({ status: 'success', reports: null }))
      ),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 502);
      return true;
    }
  );

  await assert.rejects(
    () => listAdminReports(createSession(() => ({ ok: false }))),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 401);
      return true;
    }
  );
});

test('runAdminReport forwards only validated parameters for the report', async () => {
  const session = createSession(() => ok({ status: 'success', report: REPORT }));

  const report = await runAdminReport(session, 'analytics.revenue', {
    relativeRange: '30d',
    timezone: 'Africa/Harare',
    granularity: 'week',
    currency: '',
    limit: '',
    extra: 'drop me',
  });

  assert.equal(report, REPORT);
  assert.equal(session.calls.length, 1);

  const url = new URL(session.calls[0].path, 'http://localhost');
  assert.equal(url.pathname, '/v1/admin/reports/analytics.revenue/run');
  assert.equal(
    url.search,
    '?relativeRange=30d&timezone=Africa%2FHarare&granularity=week'
  );
  assert.equal(url.searchParams.get('extra'), null);
  assert.equal(url.searchParams.get('currency'), null);
  assert.equal(url.searchParams.get('limit'), null);
});

test('runAdminReport rejects unsafe keys and invalid parameters before calling the API', async () => {
  const session = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => runAdminReport(session, '../reports', {}),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.reportKey);
      return true;
    }
  );

  assert.equal(session.calls.length, 0);

  await assert.rejects(
    () => runAdminReport(session, 'analytics.conversion', { currency: 'USD' }),
    (error) => {
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.currency);
      return true;
    }
  );

  await assert.rejects(
    () => runAdminReport(session, 'analytics.revenue', { relativeRange: '14d' }),
    (error) => {
      assert.equal(error.status, 400);
      assert.ok(error.errors.relativeRange);
      return true;
    }
  );

  assert.equal(session.calls.length, 0);

  await assert.rejects(
    () =>
      runAdminReport(
        createSession(() => ok({ status: 'success' })),
        'analytics.revenue',
        {}
      ),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 502);
      return true;
    }
  );
});

test('runAdminReport passes upstream report errors through unchanged', async () => {
  const upstream = upstreamError(
    'parameters: from must be before to',
    400,
    'INVALID_REPORT_PARAMETERS'
  );
  const session = createSession(() => {
    throw upstream;
  });

  let caught;
  try {
    await runAdminReport(session, 'analytics.revenue', {
      from: '2026-02-01',
      to: '2026-01-01',
    });
  } catch (error) {
    caught = error;
  }

  // Local validation catches this date order before the request.
  assert.ok(caught instanceof AdminBffError);
  assert.equal(caught.status, 400);
  assert.equal(caught.errorCode, 'VALIDATION_ERROR');
  assert.equal(session.calls.length, 0);

  const upstreamSession = createSession(() => {
    throw upstream;
  });

  let upstreamCaught;
  try {
    await runAdminReport(upstreamSession, 'some.unknown-report', {
      relativeRange: '30d',
    });
  } catch (error) {
    upstreamCaught = error;
  }

  assert.equal(upstreamCaught, upstream);
  assert.equal(upstreamCaught.status, 400);
  assert.equal(upstreamCaught.errorCode, 'INVALID_REPORT_PARAMETERS');
  assert.equal(upstreamSession.calls.length, 1);
});

test('listAdminReportViews encodes the reportKey filter and returns the view array', async () => {
  const session = createSession((path) => {
    assert.equal(path, '/v1/admin/report-views?reportKey=analytics.revenue');
    return ok({ status: 'success', views: [VIEW] });
  });

  const views = await listAdminReportViews(session, {
    reportKey: 'analytics.revenue',
  });

  assert.deepEqual(views, [VIEW]);
  assert.equal(session.calls.length, 1);

  const allSession = createSession((path) => {
    assert.equal(path, '/v1/admin/report-views');
    return ok({ status: 'success', views: [] });
  });
  assert.deepEqual(await listAdminReportViews(allSession), []);

  const stringSession = createSession((path) => {
    assert.equal(path, '/v1/admin/report-views?reportKey=ledger.summary');
    return ok({ status: 'success', views: [] });
  });
  assert.deepEqual(
    await listAdminReportViews(stringSession, 'ledger.summary'),
    []
  );
});

test('listAdminReportViews rejects unsafe filters and bad envelopes', async () => {
  const session = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => listAdminReportViews(session, { reportKey: '../views' }),
    (error) => {
      assert.equal(error.status, 400);
      assert.ok(error.errors.reportKey);
      return true;
    }
  );
  assert.equal(session.calls.length, 0);

  await assert.rejects(
    () =>
      listAdminReportViews(
        createSession(() => ok({ status: 'success', views: {} }))
      ),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 502);
      return true;
    }
  );
});

test('createAdminReportView validates, whitelists the body and sends an idempotency key', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, '/v1/admin/report-views');
    assert.equal(options.method, 'POST');
    return ok({ status: 'success', view: VIEW });
  });

  const view = await createAdminReportView(session, {
    reportKey: 'analytics.revenue',
    name: '  Monthly   revenue ',
    parameters: {
      relativeRange: '30d',
      timezone: 'UTC',
      unknown: 'ignored',
    },
    isDefault: true,
    extra: 'ignored',
  });

  assert.equal(view, VIEW);
  assert.equal(session.calls.length, 1);

  const options = session.calls[0].options;
  assert.ok(isUuid(options.headers['Idempotency-Key']));
  assert.deepEqual(options.body, {
    reportKey: 'analytics.revenue',
    name: 'Monthly revenue',
    isDefault: true,
    parameters: { relativeRange: '30d', timezone: 'UTC' },
  });
  assert.equal(options.body.extra, undefined);

  const secondSession = createSession(() => ok({ view: VIEW }));
  await createAdminReportView(secondSession, {
    reportKey: 'analytics.revenue',
    name: 'Another view',
  });
  assert.notEqual(
    secondSession.calls[0].options.headers['Idempotency-Key'],
    options.headers['Idempotency-Key']
  );
});

test('createAdminReportView rejects invalid input before any API call', async () => {
  const session = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => createAdminReportView(session, { reportKey: 'analytics.revenue' }),
    (error) => {
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.name);
      return true;
    }
  );

  await assert.rejects(
    () =>
      createAdminReportView(session, {
        reportKey: 'analytics.top-tours',
        name: 'Too many',
        parameters: { limit: '51' },
      }),
    (error) => {
      assert.equal(error.status, 400);
      assert.ok(error.errors.parameters);
      return true;
    }
  );

  await assert.rejects(
    () =>
      createAdminReportView(session, {
        reportKey: 'unknown.report',
        name: 'Nope',
      }),
    (error) => {
      assert.equal(error.status, 400);
      assert.ok(error.errors.reportKey);
      return true;
    }
  );

  assert.equal(session.calls.length, 0);

  await assert.rejects(
    () =>
      createAdminReportView(
        createSession(() => ok({ status: 'success' })),
        { reportKey: 'analytics.revenue', name: 'No view envelope' }
      ),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 502);
      return true;
    }
  );
});

test('updateAdminReportView sends a name PATCH with an idempotency key only', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/report-views/${VIEW_ID}`);
    assert.equal(options.method, 'PATCH');
    return ok({ status: 'success', view: { ...VIEW, name: 'Renamed' } });
  });

  const view = await updateAdminReportView(session, VIEW_ID, {
    name: '  Renamed  ',
    extra: 'ignored',
  });

  assert.equal(view.name, 'Renamed');
  assert.equal(session.calls.length, 1);
  assert.deepEqual(session.calls[0].options.body, { name: 'Renamed' });
  assert.ok(isUuid(session.calls[0].options.headers['Idempotency-Key']));
});

test('updateAdminReportView fetches the view before validating new parameters', async () => {
  const session = createSession((path, options) => {
    if (options?.method === 'PATCH') {
      return ok({
        status: 'success',
        view: {
          ...VIEW,
          parameters: { relativeRange: '90d', timezone: 'UTC' },
        },
      });
    }

    assert.equal(path, `/v1/admin/report-views/${VIEW_ID}`);
    return ok({ status: 'success', view: VIEW });
  });

  const view = await updateAdminReportView(session, VIEW_ID, {
    parameters: {
      relativeRange: '90d',
      timezone: 'UTC',
      unknown: 'ignored',
    },
  });

  assert.equal(session.calls.length, 2);
  assert.equal(session.calls[0].path, `/v1/admin/report-views/${VIEW_ID}`);
  assert.equal(session.calls[0].options?.method, undefined);
  const patch = session.calls[1];
  assert.equal(patch.options.method, 'PATCH');
  assert.deepEqual(patch.options.body, {
    parameters: { relativeRange: '90d', timezone: 'UTC' },
  });
  assert.ok(isUuid(patch.options.headers['Idempotency-Key']));
  assert.ok(view.parameters.relativeRange === '90d');
});

test('updateAdminReportView rejects parameters the owning report does not support', async () => {
  const session = createSession((path, options) => {
    if (options?.method === 'PATCH') {
      throw new Error('PATCH should not be sent');
    }

    return ok({
      status: 'success',
      view: { ...VIEW, reportKey: 'analytics.conversion' },
    });
  });

  await assert.rejects(
    () =>
      updateAdminReportView(session, VIEW_ID, {
        parameters: { currency: 'USD' },
      }),
    (error) => {
      assert.equal(error.status, 400);
      assert.equal(error.errorCode, 'VALIDATION_ERROR');
      assert.ok(error.errors.parameters);
      return true;
    }
  );

  assert.equal(session.calls.length, 1);
});

test('updateAdminReportView supports isDefault and rejects empty or invalid updates', async () => {
  const defaultSession = createSession((path, options) => {
    assert.equal(path, `/v1/admin/report-views/${VIEW_ID}`);
    assert.equal(options.method, 'PATCH');
    return ok({ status: 'success', view: { ...VIEW, isDefault: true } });
  });

  const view = await updateAdminReportView(defaultSession, VIEW_ID, {
    isDefault: true,
  });
  assert.equal(view.isDefault, true);
  assert.deepEqual(defaultSession.calls[0].options.body, { isDefault: true });

  const blocked = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => updateAdminReportView(blocked, 'not-an-object-id', { name: 'x' }),
    (error) => {
      assert.equal(error.status, 400);
      assert.ok(error.errors.viewId);
      return true;
    }
  );
  await assert.rejects(
    () => updateAdminReportView(blocked, VIEW_ID, {}),
    (error) => {
      assert.equal(error.status, 400);
      assert.ok(error.errors.form);
      return true;
    }
  );
  await assert.rejects(
    () => updateAdminReportView(blocked, VIEW_ID, { isDefault: 'yes' }),
    (error) => {
      assert.equal(error.status, 400);
      assert.ok(error.errors.isDefault);
      return true;
    }
  );
  await assert.rejects(
    () => updateAdminReportView(blocked, VIEW_ID, null),
    (error) => {
      assert.equal(error.status, 400);
      return true;
    }
  );
  assert.equal(blocked.calls.length, 0);
});

test('getAdminReportView validates ids and unwraps the view envelope', async () => {
  const session = createSession((path) => {
    assert.equal(path, `/v1/admin/report-views/${VIEW_ID}`);
    return ok({ status: 'success', view: VIEW });
  });

  const view = await getAdminReportView(session, VIEW_ID);
  assert.deepEqual(view, VIEW);

  await assert.rejects(
    () => getAdminReportView(session, 'nope'),
    (error) => {
      assert.equal(error.status, 400);
      assert.ok(error.errors.viewId);
      return true;
    }
  );

  await assert.rejects(
    () =>
      getAdminReportView(
        createSession(() => ok({ status: 'success', view: null })),
        VIEW_ID
      ),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 502);
      return true;
    }
  );
});

test('deleteAdminReportView sends DELETE and propagates upstream errors', async () => {
  const session = createSession((path, options) => {
    assert.equal(path, `/v1/admin/report-views/${VIEW_ID}`);
    assert.equal(options.method, 'DELETE');
    return ok(null);
  });

  assert.equal(await deleteAdminReportView(session, VIEW_ID), undefined);
  assert.equal(session.calls.length, 1);

  const blocked = createSession(() => {
    throw new Error('should not be called');
  });

  await assert.rejects(
    () => deleteAdminReportView(blocked, 'bad-id'),
    (error) => {
      assert.equal(error.status, 400);
      return true;
    }
  );
  assert.equal(blocked.calls.length, 0);

  const notFound = upstreamError(
    'Saved report view not found',
    404,
    'REPORT_VIEW_NOT_FOUND'
  );
  const missingSession = createSession(() => {
    throw notFound;
  });

  let caught;
  try {
    await deleteAdminReportView(missingSession, VIEW_ID);
  } catch (error) {
    caught = error;
  }

  assert.equal(caught, notFound);
  assert.equal(caught.errorCode, 'REPORT_VIEW_NOT_FOUND');
});

test('runAdminReportView returns both the report and view', async () => {
  const session = createSession((path) => {
    assert.equal(path, `/v1/admin/report-views/${VIEW_ID}/run`);
    return ok({ status: 'success', report: REPORT, view: VIEW });
  });

  const result = await runAdminReportView(session, VIEW_ID);
  assert.equal(result.report, REPORT);
  assert.equal(result.view, VIEW);
  assert.deepEqual(Object.keys(result).sort(), ['report', 'view']);
  assert.equal(session.calls.length, 1);

  await assert.rejects(
    () =>
      runAdminReportView(
        createSession(() =>
          ok({ status: 'success', report: REPORT, view: null })
        ),
        VIEW_ID
      ),
    (error) => {
      assert.ok(error instanceof AdminBffError);
      assert.equal(error.status, 502);
      return true;
    }
  );

  await assert.rejects(
    () =>
      runAdminReportView(
        createSession(() => ok({ status: 'success', view: VIEW })),
        VIEW_ID
      ),
    (error) => {
      assert.equal(error.status, 502);
      return true;
    }
  );
});

test('runAdminReportView passes REPORT_VIEW_STALE through with its status', async () => {
  const stale = upstreamError(
    'Report definition changed; re-save the view against the current definition',
    409,
    'REPORT_VIEW_STALE'
  );
  const session = createSession(() => {
    throw stale;
  });

  let caught;
  try {
    await runAdminReportView(session, VIEW_ID);
  } catch (error) {
    caught = error;
  }

  assert.equal(caught, stale);
  assert.equal(caught.status, 409);
  assert.equal(caught.errorCode, 'REPORT_VIEW_STALE');
  assert.equal(session.calls.length, 1);

  const blocked = createSession(() => {
    throw new Error('should not be called');
  });
  await assert.rejects(
    () => runAdminReportView(blocked, 'bad'),
    (error) => {
      assert.equal(error.status, 400);
      return true;
    }
  );
  assert.equal(blocked.calls.length, 0);
});
