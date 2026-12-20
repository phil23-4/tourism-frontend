import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  Money,
  Pagination,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  RECONCILIATION_PAGE_SIZE,
  RECONCILIATION_PROVIDERS,
  RECONCILIATION_PROVIDER_LABELS,
  RECONCILIATION_RUN_STATUSES,
  RECONCILIATION_RUN_STATUS_LABELS,
  buildReconciliationRunListQuery,
  formatReconciliationDate,
  isReconciliationObjectId,
  normalizeReconciliationRun,
  reconciliationProviderLabel,
  reconciliationUserLabel,
  runStatusLabel,
  runStatusTone,
  validateReconciliationRunListQuery,
} from '../../lib/reconciliation';

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  ...RECONCILIATION_RUN_STATUSES.map((status) => ({
    value: status,
    label: RECONCILIATION_RUN_STATUS_LABELS[status],
  })),
];

const PROVIDER_OPTIONS = [
  { value: '', label: 'All' },
  ...RECONCILIATION_PROVIDERS.map((provider) => ({
    value: provider,
    label: RECONCILIATION_PROVIDER_LABELS[provider],
  })),
];

function Totals({ totals }) {
  if (!Array.isArray(totals) || totals.length === 0) {
    return <span className="text-ink-muted">—</span>;
  }

  return (
    <div className="min-w-[210px] space-y-2">
      {totals.map((total) => (
        <div key={total.currency || 'unknown'} className="text-[12px] leading-[18px]">
          <p className="font-semibold text-ink">
            {total.currency || 'Unknown currency'}
          </p>
          <p className="text-ink-soft">
            Provider{' '}
            <Money
              amount={total.providerMinor}
              currency={total.currency || 'USD'}
              minor
            />{' '}
            · Local{' '}
            <Money
              amount={total.localMinor}
              currency={total.currency || 'USD'}
              minor
            />
          </p>
          <p
            className={
              total.differenceMinor === 0
                ? 'text-ink-muted'
                : 'font-medium text-danger'
            }
          >
            Difference{' '}
            <Money
              amount={total.differenceMinor}
              currency={total.currency || 'USD'}
              minor
            />
          </p>
        </div>
      ))}
    </div>
  );
}

export default function RunsSection({
  externalReloadKey = 0,
  presetReport = '',
  presetNonce = 0,
  onUnauthorized,
  onOpenExceptions,
}) {
  const [statusFilter, setStatusFilter] = useState('');
  const [provider, setProvider] = useState('');
  const [reportDraft, setReportDraft] = useState('');
  const [reportFilter, setReportFilter] = useState('');
  const [filterErrors, setFilterErrors] = useState({});
  const [page, setPage] = useState(1);
  const [runs, setRuns] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [localReload, setLocalReload] = useState(0);

  useEffect(() => {
    if (!presetReport || !isReconciliationObjectId(presetReport)) return;

    setReportDraft(presetReport);
    setReportFilter(presetReport);
    setFilterErrors({});
    setPage(1);
  }, [presetNonce, presetReport]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setLoadState('loading');
      setLoadError('');

      const params = buildReconciliationRunListQuery({
        provider,
        status: statusFilter,
        report: reportFilter,
        page,
        limit: RECONCILIATION_PAGE_SIZE,
      });

      try {
        const payload = await adminRequest(
          `/api/admin/reconciliation/runs?${params}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.runs)) {
          throw new Error(
            'The API returned an unexpected reconciliation run list response.'
          );
        }

        const nextTotalPages = Math.max(
          0,
          Number(payload?.totalPages) || 0
        );

        if (page > Math.max(1, nextTotalPages)) {
          setPage(Math.max(1, nextTotalPages));
          return;
        }

        setRuns(payload.runs.map(normalizeReconciliationRun));
        setTotalPages(nextTotalPages);
        setTotalResults(Math.max(0, Number(payload?.totalResults) || 0));
        setLoadState('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          onUnauthorized?.();
          return;
        }

        setLoadError(
          requestError?.message ||
            'We could not load reconciliation runs. Please try again.'
        );
        setLoadState('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    externalReloadKey,
    localReload,
    onUnauthorized,
    page,
    provider,
    reportFilter,
    statusFilter,
  ]);

  const applyReportFilter = (event) => {
    event.preventDefault();

    const validation = validateReconciliationRunListQuery({
      report: reportDraft,
    });
    const nextErrors = { report: validation.errors.report || '' };

    setFilterErrors(nextErrors);

    if (nextErrors.report) return;

    setPage(1);
    setReportFilter(validation.value.report || '');
  };

  const clearFilters = () => {
    setPage(1);
    setStatusFilter('');
    setProvider('');
    setReportDraft('');
    setReportFilter('');
    setFilterErrors({});
  };

  const filtered = Boolean(
    statusFilter || provider || reportFilter || reportDraft.trim()
  );

  const columns = [
    {
      key: 'run',
      header: 'Run',
      cellClassName: 'align-top',
      render: (run) => (
        <div className="min-w-[190px] max-w-[250px]">
          <p className="break-all font-mono text-[12px] font-semibold leading-[18px] text-ink">
            {run.id}
          </p>
          <div className="mt-2">
            <Badge tone={runStatusTone(run.status)}>
              {runStatusLabel(run.status)}
            </Badge>
          </div>
          {run.error ? (
            <p className="mt-2 break-words text-[12px] leading-[18px] text-danger">
              {run.error}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'report',
      header: 'Report',
      cellClassName: 'align-top',
      render: (run) => (
        <div className="min-w-[190px] max-w-[240px]">
          <p className="text-[13px] font-medium text-ink">
            {reconciliationProviderLabel(run.provider)}
          </p>
          <p className="mt-1 break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {run.reportId || '—'}
          </p>
          <p className="mt-1 text-[12px] leading-[18px] text-ink-muted">
            {formatReconciliationDate(run.periodStart) || '—'} to{' '}
            {formatReconciliationDate(run.periodEnd) || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'counts',
      header: 'Rows / matched / exceptions',
      cellClassName: 'align-top',
      render: (run) => (
        <dl className="grid min-w-[180px] grid-cols-3 gap-2 text-[12px] leading-[18px]">
          <div>
            <dt className="text-ink-muted">Rows</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-ink">
              {run.rowCount}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Matched</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-ink">
              {run.matchedCount}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Exceptions</dt>
            <dd
              className={`mt-0.5 font-semibold tabular-nums ${
                run.exceptionCount > 0 ? 'text-danger' : 'text-ink'
              }`}
            >
              {run.exceptionCount}
            </dd>
          </div>
        </dl>
      ),
    },
    {
      key: 'totals',
      header: 'Totals',
      cellClassName: 'align-top',
      render: (run) => <Totals totals={run.totals} />,
    },
    {
      key: 'people',
      header: 'Started by / completed',
      cellClassName: 'align-top',
      render: (run) => (
        <div className="min-w-[180px] max-w-[230px]">
          <p className="text-[12px] leading-[18px] text-ink-muted">
            Started by
          </p>
          <p className="break-words text-[13px] leading-[18px] text-ink-soft">
            {reconciliationUserLabel(run.startedBy) || '—'}
          </p>
          <p className="mt-1 text-[12px] leading-[18px] text-ink-muted">
            Completed
          </p>
          <p className="text-[13px] leading-[18px] text-ink-soft">
            {formatReconciliationDate(run.completedAt) || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      cellClassName: 'align-top',
      render: (run) => (
        <Link
          href={`/finance/reconciliation?tab=exceptions&run=${encodeURIComponent(run.id)}`}
          onClick={(event) => {
            if (!onOpenExceptions) return;
            event.preventDefault();
            onOpenExceptions(run.id);
          }}
          className="inline-block min-w-[110px] text-[13px] font-medium text-ink underline underline-offset-4"
        >
          View exceptions
        </Link>
      ),
    },
  ];

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="reconciliation-runs-heading"
    >
      <div>
        <p className="admin-eyebrow">Provider vs local</p>
        <h2
          id="reconciliation-runs-heading"
          className="mt-1 text-lg font-semibold"
        >
          Reconciliation runs
        </h2>
        <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
          Each run compares a settlement report with local records and reports
          its matched rows, exceptions and provider/local totals.
        </p>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-soft">Status</p>
          <FilterChips
            label="Filter runs by status"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(value) => {
              setPage(1);
              setStatusFilter(value);
            }}
          />
        </div>
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-soft">
            Provider
          </p>
          <FilterChips
            label="Filter runs by provider"
            options={PROVIDER_OPTIONS}
            value={provider}
            onChange={(value) => {
              setPage(1);
              setProvider(value);
            }}
          />
        </div>
      </div>

      <form
        onSubmit={applyReportFilter}
        className="mt-5 flex flex-wrap items-start gap-4"
      >
        <FormField
          id="reconciliation-runs-report-filter"
          label="Report id"
          error={filterErrors.report}
          hint="Show runs for one settlement report."
          className="w-full sm:w-[330px]"
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="text"
              value={reportDraft}
              autoComplete="off"
              spellCheck={false}
              placeholder="24-character report id"
              onChange={(event) => {
                setReportDraft(event.target.value);
                if (filterErrors.report) {
                  setFilterErrors({ report: '' });
                }
              }}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              className="admin-field font-mono"
            />
          )}
        </FormField>

        <div className="flex flex-wrap items-center gap-2 sm:mt-7">
          <Button type="submit" variant="soft">
            Apply report filter
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={clearFilters}
            disabled={!filtered}
          >
            Clear filters
          </Button>
        </div>
      </form>

      <div className="mt-5">
        <DataTable
          caption="Reconciliation runs"
          columns={columns}
          rows={runs}
          rowKey={(run) => run.id}
          loading={loadState === 'loading'}
          loadingLabel="Loading reconciliation runs…"
          loadingRows={4}
          error={loadState === 'error' ? loadError : ''}
          errorTitle="We could not load reconciliation runs."
          onRetry={() => setLocalReload((key) => key + 1)}
          minWidthClass="min-w-[1180px]"
          empty={
            <EmptyState
              variant="inline"
              title={
                filtered
                  ? 'No reconciliation runs match these filters'
                  : 'No reconciliation runs yet'
              }
              description={
                filtered
                  ? 'Clear the filters or try another status, provider or report id.'
                  : 'Open Settlement reports and choose Run reconciliation to compare a report with local records.'
              }
            />
          }
        />
      </div>

      {loadState === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'run' : 'runs'}
          </p>
          {totalPages > 1 ? (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
