import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  EmptyState,
  FilterChips,
  Pagination,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  RECONCILIATION_PAGE_SIZE,
  RECONCILIATION_PROVIDERS,
  RECONCILIATION_PROVIDER_LABELS,
  SETTLEMENT_REPORT_STATUSES,
  SETTLEMENT_REPORT_STATUS_LABELS,
  buildReconciliationReportListQuery,
  formatReconciliationDate,
  generateIdempotencyKey,
  normalizeReconciliationRun,
  normalizeSettlementReport,
  reconciliationErrorMessage,
  reconciliationProviderLabel,
  reconciliationUserLabel,
  reportStatusLabel,
  reportStatusTone,
  shouldRetainIdempotencyKey,
} from '../../lib/reconciliation';

const PROVIDER_OPTIONS = [
  { value: '', label: 'All' },
  ...RECONCILIATION_PROVIDERS.map((provider) => ({
    value: provider,
    label: RECONCILIATION_PROVIDER_LABELS[provider],
  })),
];

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  ...SETTLEMENT_REPORT_STATUSES.map((status) => ({
    value: status,
    label: SETTLEMENT_REPORT_STATUS_LABELS[status],
  })),
];

function ImportedBy({ user }) {
  const label = reconciliationUserLabel(user);

  if (!label) return <span className="text-ink-muted">—</span>;

  return (
    <div className="min-w-[150px] max-w-[220px]">
      <p className="break-words text-[13px] text-ink-soft">{label}</p>
      {user?.username && user?.email ? (
        <p className="mt-0.5 break-words text-[12px] leading-[18px] text-ink-muted">
          {user.email}
        </p>
      ) : null}
    </div>
  );
}

export default function ReportsSection({
  canManage = false,
  externalReloadKey = 0,
  onUnauthorized,
  onRunCompleted,
  onOpenRuns,
}) {
  const [provider, setProvider] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [reports, setReports] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [localReload, setLocalReload] = useState(0);
  const [selectedReport, setSelectedReport] = useState(null);
  const [includeUnreportedLocal, setIncludeUnreportedLocal] = useState(true);
  const [dialogError, setDialogError] = useState('');
  const [running, setRunning] = useState(false);
  const idempotencyKeyRef = useRef('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setLoadState('loading');
      setLoadError('');

      const params = buildReconciliationReportListQuery({
        provider,
        status: statusFilter,
        page,
        limit: RECONCILIATION_PAGE_SIZE,
      });

      try {
        const payload = await adminRequest(
          `/api/admin/reconciliation/reports?${params}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.reports)) {
          throw new Error(
            'The API returned an unexpected reconciliation report list response.'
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

        setReports(payload.reports.map(normalizeSettlementReport));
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
            'We could not load reconciliation reports. Please try again.'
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
    statusFilter,
  ]);

  const openRunDialog = (report) => {
    idempotencyKeyRef.current = '';
    setDialogError('');
    setIncludeUnreportedLocal(true);
    setSelectedReport(report);
  };

  const closeRunDialog = () => {
    if (running) return;
    setSelectedReport(null);
    setDialogError('');
  };

  const confirmRun = async () => {
    if (running || !selectedReport) return;

    setRunning(true);
    setDialogError('');

    let key = idempotencyKeyRef.current;

    if (!key) {
      key = generateIdempotencyKey();
      idempotencyKeyRef.current = key;
    }

    try {
      const payload = await adminRequest('/api/admin/reconciliation/runs', {
        method: 'POST',
        body: {
          reportId: selectedReport.id,
          includeUnreportedLocal,
        },
        headers: { 'Idempotency-Key': key },
      });

      if (!payload?.run) {
        throw new Error(
          'The API returned an unexpected reconciliation run response.'
        );
      }

      const run = normalizeReconciliationRun(payload.run);

      if (!run.id) {
        throw new Error(
          'The API returned an unexpected reconciliation run response.'
        );
      }

      idempotencyKeyRef.current = '';
      setSelectedReport(null);
      onRunCompleted?.(run);
    } catch (requestError) {
      if (requestError?.status === 401) {
        onUnauthorized?.();
        return;
      }

      if (!shouldRetainIdempotencyKey(requestError)) {
        idempotencyKeyRef.current = '';
      }

      setDialogError(
        reconciliationErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not start that reconciliation run. Please try again.'
        )
      );
    } finally {
      setRunning(false);
    }
  };

  const filtered = Boolean(provider || statusFilter);

  const clearFilters = () => {
    setPage(1);
    setProvider('');
    setStatusFilter('');
  };

  const columns = [
    {
      key: 'report',
      header: 'Report',
      cellClassName: 'align-top',
      render: (report) => (
        <div className="min-w-[210px] max-w-[280px]">
          <p className="break-all font-mono text-[12px] font-semibold leading-[18px] text-ink">
            {report.reportKey || report.id}
          </p>
          <p className="mt-1 break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {report.id}
          </p>
        </div>
      ),
    },
    {
      key: 'provider',
      header: 'Provider',
      cellClassName: 'align-top',
      render: (report) => (
        <div className="min-w-[100px]">
          <p className="text-[13px] font-medium text-ink">
            {reconciliationProviderLabel(report.provider)}
          </p>
          {report.source ? (
            <p className="mt-1 break-words text-[12px] leading-[18px] text-ink-muted">
              {report.source}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'period',
      header: 'Period',
      cellClassName: 'align-top',
      render: (report) => (
        <div className="min-w-[190px] text-[13px] leading-[20px] text-ink-soft">
          <p>
            {formatReconciliationDate(report.periodStart) || '—'}
          </p>
          <p className="text-ink-muted">
            to {formatReconciliationDate(report.periodEnd) || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'rows',
      header: 'Rows',
      align: 'right',
      cellClassName: 'align-top whitespace-nowrap',
      render: (report) => (
        <span className="text-[13px] tabular-nums text-ink-soft">
          {report.rowCount}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (report) => (
        <Badge tone={reportStatusTone(report.status)}>
          {reportStatusLabel(report.status)}
        </Badge>
      ),
    },
    {
      key: 'imported',
      header: 'Imported',
      cellClassName: 'align-top',
      render: (report) => (
        <div className="min-w-[150px]">
          <p className="text-[13px] leading-[18px] text-ink-soft">
            {formatReconciliationDate(report.importedAt) || '—'}
          </p>
          <div className="mt-1">
            <ImportedBy user={report.importedBy} />
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      cellClassName: 'align-top',
      render: (report) => (
        <div className="flex min-w-[150px] flex-col items-start gap-2">
          {canManage ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openRunDialog(report)}
            >
              Run reconciliation
            </Button>
          ) : null}
          <Link
            href={`/finance/reconciliation?tab=runs&report=${encodeURIComponent(report.id)}`}
            onClick={(event) => {
              if (!onOpenRuns) return;
              event.preventDefault();
              onOpenRuns(report.id);
            }}
            className="text-[13px] font-medium text-ink underline underline-offset-4"
          >
            View runs
          </Link>
        </div>
      ),
    },
  ];

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="reconciliation-reports-heading"
    >
      <div>
        <p className="admin-eyebrow">Settlement imports</p>
        <h2
          id="reconciliation-reports-heading"
          className="mt-1 text-lg font-semibold"
        >
          Settlement reports
        </h2>
        <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
          Imported provider settlement reports. Run a reconciliation to match
          the report rows against local payments, refunds and payouts.
        </p>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-soft">
            Provider
          </p>
          <FilterChips
            label="Filter reports by provider"
            options={PROVIDER_OPTIONS}
            value={provider}
            onChange={(value) => {
              setPage(1);
              setProvider(value);
            }}
          />
        </div>
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-soft">
            Status
          </p>
          <FilterChips
            label="Filter reports by status"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(value) => {
              setPage(1);
              setStatusFilter(value);
            }}
          />
        </div>
      </div>

      {filtered ? (
        <div className="mt-4">
          <Button variant="secondary" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      ) : null}

      <div className="mt-5">
        <DataTable
          caption="Settlement reports"
          columns={columns}
          rows={reports}
          rowKey={(report) => report.id}
          loading={loadState === 'loading'}
          loadingLabel="Loading settlement reports…"
          loadingRows={4}
          error={loadState === 'error' ? loadError : ''}
          errorTitle="We could not load settlement reports."
          onRetry={() => setLocalReload((key) => key + 1)}
          minWidthClass="min-w-[1120px]"
          empty={
            <EmptyState
              variant="inline"
              title={
                filtered
                  ? 'No settlement reports match these filters'
                  : 'No settlement reports yet'
              }
              description={
                filtered
                  ? 'Clear the filters or choose another provider or status.'
                  : 'Import a JSON or CSV settlement report from the Imports section to start reconciling.'
              }
            />
          }
        />
      </div>

      {loadState === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'report' : 'reports'}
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

      <ConfirmDialog
        open={Boolean(selectedReport)}
        onClose={closeRunDialog}
        title="Run reconciliation"
        description={
          selectedReport
            ? `Match ${reconciliationProviderLabel(selectedReport.provider)} settlement report ${selectedReport.reportKey || selectedReport.id} (${selectedReport.rowCount} rows) against local records.`
            : ''
        }
        confirmLabel="Run reconciliation"
        pendingLabel="Running…"
        pending={running}
        error={dialogError}
        onConfirm={confirmRun}
      >
        <label className="flex items-start gap-3 text-sm text-ink-soft">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 rounded border-line-strong"
            checked={includeUnreportedLocal}
            onChange={(event) => {
              idempotencyKeyRef.current = '';
              setIncludeUnreportedLocal(event.target.checked);
            }}
            disabled={running}
          />
          <span>
            <span className="block font-medium text-ink">
              Include unreported local records
            </span>
            <span className="mt-1 block text-[13px] leading-[18px] text-ink-muted">
              Flag local payments, refunds and payouts in this period that are
              missing from the provider report.
            </span>
          </span>
        </label>
      </ConfirmDialog>
    </section>
  );
}
