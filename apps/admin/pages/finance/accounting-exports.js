import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../components/AdminShell';
import AccountingExportDetail from '../../components/accounting-exports/AccountingExportDetail';
import AccountingExportList from '../../components/accounting-exports/AccountingExportList';
import CreateAccountingExportForm from '../../components/accounting-exports/CreateAccountingExportForm';
import ExporterCatalogue from '../../components/accounting-exports/ExporterCatalogue';
import AccountingIntegrityReport from '../../components/accounting-exports/AccountingIntegrityReport';
import {
  Button,
  FilterChips,
  InlineMessage,
  Pagination,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import { hasPermission } from '../../lib/permissions';
import {
  ACCOUNTING_EXPORT_KINDS,
  ACCOUNTING_EXPORT_PAGE_SIZE,
  ACCOUNTING_EXPORT_STATUSES,
  ACCOUNTING_EXPORT_STATUS_LABELS,
  accountingExportErrorMessage,
  accountingExportFormatLabel,
  accountingExportKindLabel,
  accountingExportStatusLabel,
  buildAccountingExportListQuery,
  normalizeAccountingExportJob,
  normalizeAccountingExporter,
} from '../../lib/accounting-exports';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  ...ACCOUNTING_EXPORT_STATUSES.map((status) => ({
    value: status,
    label: ACCOUNTING_EXPORT_STATUS_LABELS[status],
  })),
];

const KIND_FILTERS = [
  { value: '', label: 'All' },
  ...ACCOUNTING_EXPORT_KINDS.map((kind) => ({
    value: kind,
    label: accountingExportKindLabel(kind),
  })),
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function AccountingExportsPage({ admin }) {
  const router = useRouter();
  const canExport = hasPermission(admin, 'accounting.export');

  const [reloadKey, setReloadKey] = useState(0);
  const [exporters, setExporters] = useState([]);
  const [exportersStatus, setExportersStatus] = useState('loading');
  const [exportersError, setExportersError] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [page, setPage] = useState(1);
  const [jobs, setJobs] = useState([]);
  const [jobsStatus, setJobsStatus] = useState('loading');
  const [jobsError, setJobsError] = useState('');
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);

  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailStatus, setDetailStatus] = useState('idle');
  const [detailError, setDetailError] = useState('');

  const [notice, setNotice] = useState('');

  const handleRefresh = () => setReloadKey((key) => key + 1);
  const redirectToSignIn = () => router.replace('/signin');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    setExportersStatus('loading');
    setExportersError('');

    adminRequest('/api/admin/accounting/exporters', {
      signal: controller.signal,
    })
      .then((payload) => {
        if (!active) return;

        if (!Array.isArray(payload?.exporters)) {
          throw new Error(
            'The server returned an unexpected exporter catalogue response.'
          );
        }

        setExporters(payload.exporters.map(normalizeAccountingExporter));
        setExportersStatus('ready');
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          router.replace('/signin');
          return;
        }

        setExportersError(
          accountingExportErrorMessage(
            requestError?.errorCode,
            requestError?.message ||
              'We could not load the accounting exporter catalogue. Please try again.'
          )
        );
        setExportersStatus('error');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, router]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    setJobsStatus('loading');
    setJobsError('');

    const params = buildAccountingExportListQuery({
      page,
      limit: ACCOUNTING_EXPORT_PAGE_SIZE,
      status: statusFilter,
      kind: kindFilter,
    });

    adminRequest(`/api/admin/accounting/exports?${params}`, {
      signal: controller.signal,
    })
      .then((payload) => {
        if (!active) return;

        if (!Array.isArray(payload?.exports)) {
          throw new Error(
            'The server returned an unexpected export list response.'
          );
        }

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        const maxPage = Math.max(1, nextTotalPages);

        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setJobs(payload.exports.map(normalizeAccountingExportJob));
        setTotalPages(nextTotalPages);
        setTotalResults(Math.max(0, Number(payload?.totalResults) || 0));
        setJobsStatus('ready');
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          router.replace('/signin');
          return;
        }

        setJobsError(
          accountingExportErrorMessage(
            requestError?.errorCode,
            requestError?.message ||
              'We could not load accounting exports. Please try again.'
          )
        );
        setJobsStatus('error');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [kindFilter, page, reloadKey, router, statusFilter]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      setDetailStatus('idle');
      setDetailError('');
      return undefined;
    }

    let active = true;
    const controller = new AbortController();

    setDetailStatus('loading');
    setDetailError('');

    adminRequest(
      `/api/admin/accounting/exports/${encodeURIComponent(selectedId)}`,
      { signal: controller.signal }
    )
      .then((payload) => {
        if (!active) return;

        if (
          !payload?.exportJob ||
          typeof payload.exportJob !== 'object' ||
          !payload.exportJob.id
        ) {
          throw new Error(
            'The server returned an unexpected export detail response.'
          );
        }

        setDetail(normalizeAccountingExportJob(payload.exportJob));
        setDetailStatus('ready');
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          router.replace('/signin');
          return;
        }

        setDetailError(
          accountingExportErrorMessage(
            requestError?.errorCode,
            requestError?.message ||
              'We could not load that accounting export. Please try again.'
          )
        );
        setDetailStatus('error');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, router, selectedId]);

  const filtered = Boolean(statusFilter || kindFilter);

  const clearFilters = () => {
    setPage(1);
    setStatusFilter('');
    setKindFilter('');
  };

  const handleCreated = (exportJob) => {
    setNotice(
      `${accountingExportKindLabel(
        exportJob.kind
      )} export (${accountingExportFormatLabel(
        exportJob.format
      )}) is ${accountingExportStatusLabel(
        exportJob.status
      ).toLowerCase()}. Use Refresh to check progress, then open its details to download it.`
    );
    setReloadKey((key) => key + 1);
  };

  const handleSelect = (exportId) => {
    if (exportId === selectedId) {
      setReloadKey((key) => key + 1);
      return;
    }

    setSelectedId(exportId);
    setDetail(null);
    setDetailError('');
    setDetailStatus('loading');
  };

  const refreshing =
    exportersStatus === 'loading' ||
    jobsStatus === 'loading' ||
    detailStatus === 'loading';

  return (
    <AdminShell
      admin={admin}
      title="Accounting exports"
      description="Create and download ledger, invoice and credit-note exports for accounting and reconciliation."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={refreshing}
          onClick={handleRefresh}
        >
          Refresh
        </Button>
      }
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
          <Link
            href="/finance/ledger"
            className="text-ink underline underline-offset-4"
          >
            Finance ledger
          </Link>
          <Link
            href="/reports?report=ledger.summary"
            className="text-ink underline underline-offset-4"
          >
            Ledger summary report
          </Link>
        </div>

        <AccountingIntegrityReport />

        <ExporterCatalogue
          exporters={exporters}
          loading={exportersStatus === 'loading'}
          error={exportersStatus === 'error' ? exportersError : ''}
          onRetry={handleRefresh}
        />

        {canExport ? (
          exporters.length > 0 ? (
            <CreateAccountingExportForm
              exporters={exporters}
              onCreated={handleCreated}
              onUnauthorized={redirectToSignIn}
            />
          ) : null
        ) : (
          <InlineMessage tone="info">
            You have read-only access to accounting exports. Ask for the
            accounting.export permission to create and download exports.
          </InlineMessage>
        )}

        <section
          className="space-y-4"
          aria-labelledby="accounting-export-jobs-heading"
        >
          <div>
            <h2
              id="accounting-export-jobs-heading"
              className="text-base font-semibold text-ink"
            >
              Export jobs
            </h2>
            <p className="mt-1 max-w-[720px] text-sm leading-[22px] text-ink-muted">
              Exports are generated in the background and do not update
              automatically. Use Refresh to see the latest status.
            </p>
          </div>

          <div className="admin-panel p-5 sm:p-6">
            <div className="grid gap-5 lg:grid-cols-2">
              <div>
                <p className="mb-2 text-[13px] font-medium text-ink-soft">
                  Status
                </p>
                <FilterChips
                  label="Filter accounting exports by status"
                  options={STATUS_FILTERS}
                  value={statusFilter}
                  onChange={(value) => {
                    setPage(1);
                    setStatusFilter(value);
                  }}
                />
              </div>
              <div>
                <p className="mb-2 text-[13px] font-medium text-ink-soft">
                  Kind
                </p>
                <FilterChips
                  label="Filter accounting exports by kind"
                  options={KIND_FILTERS}
                  value={kindFilter}
                  onChange={(value) => {
                    setPage(1);
                    setKindFilter(value);
                  }}
                />
              </div>
            </div>
          </div>

          <AccountingExportList
            exports={jobs}
            loading={jobsStatus === 'loading'}
            error={jobsStatus === 'error' ? jobsError : ''}
            filtered={filtered}
            selectedId={selectedId}
            onSelect={handleSelect}
            onRetry={handleRefresh}
            onClearFilters={clearFilters}
          />

          {jobsStatus === 'ready' ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-muted">
                <span className="tabular-nums">{totalResults}</span>{' '}
                {totalResults === 1 ? 'export' : 'exports'}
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

        <AccountingExportDetail
          job={detail}
          loading={detailStatus === 'loading'}
          error={detailError}
          canExport={canExport}
          onRefresh={handleRefresh}
          onUnauthorized={redirectToSignIn}
        />
      </div>
    </AdminShell>
  );
}
