import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../components/AdminShell';
import ReportCatalogue from '../components/reports/ReportCatalogue';
import ReportParameters from '../components/reports/ReportParameters';
import ReportResult, {
  ResolvedReportParameters,
} from '../components/reports/ReportResult';
import SavedReportViews from '../components/reports/SavedReportViews';
import {
  EmptyState,
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../components/ui';
import { adminRequest } from '../lib/admin-client';
import { requireAdminPage } from '../lib/admin-page';
import { hasPermission } from '../lib/permissions';
import {
  buildReportQueryString,
  defaultReportControls,
  normalizeReportCatalogue,
  reportErrorMessage,
  reportParametersFromControls,
  validateReportParameters,
} from '../lib/reports';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default function ReportsPage({ admin }) {
  const router = useRouter();
  const requestedReport = useMemo(() => {
    const raw = firstQueryValue(router.query.report);
    return typeof raw === 'string' ? raw.trim() : '';
  }, [router.query.report]);

  const [catalogue, setCatalogue] = useState([]);
  const [catalogueStatus, setCatalogueStatus] = useState('loading');
  const [catalogueError, setCatalogueError] = useState('');
  const [catalogueReloadKey, setCatalogueReloadKey] = useState(0);
  const [catalogueNotice, setCatalogueNotice] = useState('');

  const [selectedKey, setSelectedKey] = useState(null);
  const [controls, setControls] = useState(null);
  const [controlsKey, setControlsKey] = useState(null);

  const [runStatus, setRunStatus] = useState('idle');
  const [runResult, setRunResult] = useState(null);
  const [runError, setRunError] = useState('');
  const [runNotice, setRunNotice] = useState('');
  const runSeq = useRef(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setCatalogueStatus('loading');
      setCatalogueError('');

      try {
        const payload = await adminRequest('/api/admin/reports', {
          signal: controller.signal,
        });

        if (!active) return;

        setCatalogue(normalizeReportCatalogue(payload?.reports));
        setCatalogueStatus('ready');
      } catch (error) {
        if (!active || error?.name === 'AbortError') return;

        if (error?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setCatalogueError(
          reportErrorMessage(
            error?.errorCode,
            error?.message ||
              'We could not load the report catalogue. Please try again.'
          )
        );
        setCatalogueStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [catalogueReloadKey, router]);

  // Keep the selected report in step with ?report=<key>. Unknown keys fall
  // back to the first report the caller may read and rewrite the query. This
  // effect intentionally does not depend on the local selection: a selection
  // updates local state and the query together, and the URL change then
  // confirms the same key instead of racing back to the previous one.
  useEffect(() => {
    if (catalogueStatus !== 'ready') return;

    if (catalogue.length === 0) {
      setSelectedKey(null);
      return;
    }

    if (requestedReport) {
      const found = catalogue.find((report) => report.key === requestedReport);

      if (found) {
        setSelectedKey((current) =>
          current === found.key ? current : found.key
        );
        return;
      }

      const fallback = catalogue[0];

      setCatalogueNotice(
        `“${requestedReport}” is not in your report catalogue. Showing ${fallback.label} instead.`
      );
      setSelectedKey(fallback.key);

      router.replace(
        { pathname: '/reports', query: { ...router.query, report: fallback.key } },
        undefined,
        { shallow: true, scroll: false }
      );
      return;
    }

    setSelectedKey((current) =>
      current && catalogue.some((report) => report.key === current)
        ? current
        : catalogue[0].key
    );
  }, [catalogueStatus, catalogue, requestedReport, router]);

  // Switching report resets the controls to the report's server defaults and
  // discards any result from the previous report.
  useEffect(() => {
    if (!selectedKey) {
      setControls(null);
      setControlsKey(null);
      return;
    }

    if (controlsKey === selectedKey) return;

    const report = catalogue.find((item) => item.key === selectedKey);

    if (!report) return;

    runSeq.current += 1;
    setControls(defaultReportControls(report));
    setControlsKey(selectedKey);
    setRunStatus('idle');
    setRunResult(null);
    setRunError('');
    setRunNotice('');
  }, [selectedKey, catalogue, controlsKey]);

  const selectedReport = selectedKey
    ? catalogue.find((report) => report.key === selectedKey) || null
    : null;
  const controlsReady = Boolean(
    selectedReport && controls && controlsKey === selectedReport.key
  );

  const chooseReport = (key) => {
    if (!key) return;

    setCatalogueNotice('');
    setSelectedKey(key);
    router.replace(
      { pathname: '/reports', query: { ...router.query, report: key } },
      undefined,
      { shallow: true, scroll: false }
    );
  };

  const handleRun = async () => {
    if (!selectedReport || !controls || runStatus === 'loading') return;

    setRunNotice('');

    const candidate = reportParametersFromControls(
      controls,
      selectedReport.key
    );
    const validation = validateReportParameters(candidate, {
      reportKey: selectedReport.key,
    });

    if (!validation.valid) {
      runSeq.current += 1;
      setRunResult(null);
      setRunStatus('error');
      setRunError(
        Object.values(validation.errors)[0] ||
          'Check the report parameters and try again.'
      );
      return;
    }

    runSeq.current += 1;
    const sequence = runSeq.current;

    setRunStatus('loading');
    setRunError('');
    setRunResult(null);

    try {
      const query = buildReportQueryString(validation.value);
      const payload = await adminRequest(
        `/api/admin/reports/${encodeURIComponent(selectedReport.key)}/run${
          query ? `?${query}` : ''
        }`
      );

      if (sequence !== runSeq.current) return;

      if (!payload?.report || typeof payload.report !== 'object') {
        throw new Error('The API returned an unexpected report response.');
      }

      setRunResult(payload.report);
      setRunStatus('ready');
    } catch (error) {
      if (sequence !== runSeq.current) return;

      if (error?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setRunError(
        reportErrorMessage(
          error?.errorCode,
          error?.message || 'We could not run that report. Please try again.'
        )
      );
      setRunStatus('error');
    }
  };

  const handleReset = () => {
    if (!selectedReport) return;

    runSeq.current += 1;
    setControls(defaultReportControls(selectedReport));
    setControlsKey(selectedReport.key);
    setRunStatus('idle');
    setRunResult(null);
    setRunError('');
    setRunNotice('');
  };

  const handleViewRun = (report, view) => {
    runSeq.current += 1;
    setRunError('');
    setRunResult(report);
    setRunStatus('ready');
    setRunNotice(
      view?.name
        ? `Showing results from saved view “${view.name}”.`
        : 'Showing results from a saved view.'
    );
  };

  return (
    <AdminShell
      admin={admin}
      title="Reports"
      description="Run analytics and ledger reports, then save the parameters you use most as private views."
    >
      <div className="space-y-6">
        <section className="admin-panel p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="admin-eyebrow">Reporting</p>
              <h2 className="mt-1 text-xl font-semibold">Admin reports</h2>
              <p className="mt-1 max-w-3xl text-sm leading-[22px] text-ink-soft">
                These reports use the API&apos;s report definitions for
                analytics and ledger movements. Adjust the parameters, run the
                report, then save the set you use most as a private view.
                Money values are formatted from minor units.
              </p>
            </div>
            <nav
              aria-label="Report links"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium"
            >
              <Link
                href="/"
                className="text-ink underline underline-offset-4"
              >
                Overview
              </Link>
              <Link
                href="/reports?report=ledger.summary"
                className="text-ink underline underline-offset-4"
              >
                Ledger summary
              </Link>
              <Link
                href="/finance/ledger"
                className="text-ink underline underline-offset-4"
              >
                Finance ledger
              </Link>
              {hasPermission(admin, 'accounting.read') ? (
                <Link
                  href="/finance/accounting-exports"
                  className="text-ink underline underline-offset-4"
                >
                  Accounting exports
                </Link>
              ) : null}
              <a
                href="#saved-views"
                className="text-ink underline underline-offset-4"
              >
                Saved report views
              </a>
            </nav>
          </div>
        </section>

        {catalogueStatus === 'loading' ? (
          <div
            role="status"
            aria-live="polite"
            className="admin-panel p-5 sm:p-6"
          >
            <p className="sr-only">Loading the report catalogue…</p>
            <Skeleton className="h-5 w-48" />
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-line-soft p-4"
                >
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="mt-3 h-3 w-24" />
                  <Skeleton className="mt-4 h-3 w-full" />
                  <Skeleton className="mt-2 h-3 w-2/3" />
                </div>
              ))}
            </div>
          </div>
        ) : catalogueStatus === 'error' ? (
          <ErrorState
            title="We could not load the report catalogue."
            description={catalogueError}
            onRetry={() => setCatalogueReloadKey((key) => key + 1)}
          />
        ) : catalogue.length === 0 ? (
          <EmptyState
            title="No reports are available."
            description="Your role may not include analytics.read, or the report catalogue is empty. Ask an administrator to review your permissions."
          />
        ) : (
          <>
            {catalogueNotice ? (
              <InlineMessage tone="warning">{catalogueNotice}</InlineMessage>
            ) : null}

            <ReportCatalogue
              reports={catalogue}
              selectedKey={selectedKey}
              onSelect={chooseReport}
            />

            {selectedReport && controlsReady ? (
              <>
                <ReportParameters
                  report={selectedReport}
                  controls={controls}
                  onChange={setControls}
                  onRun={handleRun}
                  onReset={handleReset}
                  running={runStatus === 'loading'}
                  error={runStatus === 'error' ? runError : ''}
                />

                <section
                  id="report-result"
                  aria-labelledby="report-result-heading"
                  className="space-y-4"
                >
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="admin-eyebrow">Report result</p>
                      <h2
                        id="report-result-heading"
                        className="mt-1 text-xl font-semibold"
                      >
                        {runResult ? selectedReport.label : 'Results'}
                      </h2>
                    </div>
                    {runResult ? (
                      <p className="text-[12px] text-ink-muted">
                        <span className="font-mono">{runResult.key}</span> ·
                        definition version {runResult.version ?? '—'}
                      </p>
                    ) : null}
                  </div>

                  {runStatus === 'loading' ? (
                    <div
                      role="status"
                      aria-live="polite"
                      className="admin-panel p-5 sm:p-6"
                    >
                      <p className="text-sm text-ink-soft">
                        Running the report…
                      </p>
                      <Skeleton className="mt-4 h-4 w-full" />
                      <Skeleton className="mt-2 h-4 w-2/3" />
                      <Skeleton className="mt-4 h-24 w-full" />
                    </div>
                  ) : runStatus === 'ready' && runResult ? (
                    <>
                      {runNotice ? (
                        <InlineMessage tone="success">
                          {runNotice}
                        </InlineMessage>
                      ) : null}
                      <ResolvedReportParameters report={runResult} />
                      <ReportResult report={runResult} />
                    </>
                  ) : runStatus === 'error' ? (
                    <div className="rounded-2xl border border-dashed border-line-strong bg-surface-raised px-5 py-8 text-center">
                      <p className="text-sm font-medium text-ink">
                        The report did not run.
                      </p>
                      <p className="mx-auto mt-1 max-w-[480px] text-sm leading-[22px] text-ink-muted">
                        Fix the parameters shown in the form above and run the
                        report again.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-line-strong bg-surface-raised px-5 py-10 text-center">
                      <p className="text-sm font-medium text-ink">
                        No report result yet.
                      </p>
                      <p className="mx-auto mt-1 max-w-[480px] text-sm leading-[22px] text-ink-muted">
                        Choose the parameters above and select Run report.
                      </p>
                    </div>
                  )}
                </section>

                <SavedReportViews
                  key={selectedReport.key}
                  report={selectedReport}
                  controls={controls}
                  onRunReport={handleViewRun}
                />
              </>
            ) : (
              <div
                role="status"
                aria-live="polite"
                className="admin-panel p-5 sm:p-6"
              >
                <p className="sr-only">Preparing the report controls…</p>
                <Skeleton className="h-4 w-48" />
                <Skeleton className="mt-4 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-2/3" />
              </div>
            )}
          </>
        )}
      </div>
    </AdminShell>
  );
}
