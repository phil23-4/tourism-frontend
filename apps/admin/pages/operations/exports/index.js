import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import CreateExportForm from '../../../components/exports/CreateExportForm';
import ExportStatusBadge from '../../../components/exports/ExportStatusBadge';
import ExporterCatalogue from '../../../components/exports/ExporterCatalogue';
import {
  Button,
  DataTable,
  EmptyState,
  FormField,
  InlineMessage,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  EXPORT_PAGE_SIZE,
  EXPORT_STATUSES,
  buildExportListQuery,
  exportErrorMessage,
  exportFormatLabel,
  exportKindLabel,
  exportRequestedByLabel,
  exportStatusLabel,
  formatExportDate,
  formatExportFileSize,
  normalizeExportJob,
  normalizeExporter,
  validateExportListQuery,
} from '../../../lib/exports';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function initialFilters(query = {}) {
  return {
    status:
      typeof query.status === 'string' && EXPORT_STATUSES.includes(query.status)
        ? query.status
        : '',
    kind: typeof query.kind === 'string' ? query.kind : '',
    requestedBy:
      typeof query.requestedBy === 'string' ? query.requestedBy : '',
  };
}

function operationHref(job) {
  return `/operations/exports/${encodeURIComponent(job.id)}`;
}

export default function ExportsPage({ admin }) {
  const router = useRouter();
  const canCreate = hasPermission(admin, 'exports.create');
  const [reloadKey, setReloadKey] = useState(0);

  const [exporters, setExporters] = useState([]);
  const [exportersStatus, setExportersStatus] = useState('loading');
  const [exportersError, setExportersError] = useState('');

  const [filters, setFilters] = useState(() => initialFilters(router.query));
  const [draft, setDraft] = useState(filters);
  const [fieldErrors, setFieldErrors] = useState({});
  const [page, setPage] = useState(1);
  const [jobs, setJobs] = useState([]);
  const [jobsStatus, setJobsStatus] = useState('loading');
  const [jobsError, setJobsError] = useState('');
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    setExportersStatus('loading');
    setExportersError('');

    adminRequest('/api/admin/exports/exporters', { signal: controller.signal })
      .then((payload) => {
        if (!active) return;

        if (!Array.isArray(payload?.exporters)) {
          throw new Error(
            'The server returned an unexpected exporter catalogue response.'
          );
        }

        setExporters(payload.exporters.map(normalizeExporter));
        setExportersStatus('ready');
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          router.replace('/signin');
          return;
        }

        setExportersError(
          exportErrorMessage(
            requestError?.errorCode,
            requestError?.message ||
              'We could not load the exporter catalogue. Please try again.'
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

    const params = buildExportListQuery({
      page,
      limit: EXPORT_PAGE_SIZE,
      status: filters.status,
      kind: filters.kind,
      requestedBy: filters.requestedBy,
    });

    adminRequest(`/api/admin/exports?${params}`, { signal: controller.signal })
      .then((payload) => {
        if (!active) return;

        if (!Array.isArray(payload?.exports)) {
          throw new Error('The server returned an unexpected export list response.');
        }

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        const maxPage = Math.max(1, nextTotalPages);
        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setJobs(payload.exports.map(normalizeExportJob));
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
          exportErrorMessage(
            requestError?.errorCode,
            requestError?.message || 'We could not load exports. Please try again.'
          )
        );
        setJobsStatus('error');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, page, reloadKey, router]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  const applyDraft = (event) => {
    event.preventDefault();
    const validation = validateExportListQuery(draft);

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setPage(1);
    setFilters({
      status: validation.value.status || '',
      kind: validation.value.kind || '',
      requestedBy: validation.value.requestedBy || '',
    });
  };

  const clearFilters = () => {
    const empty = { status: '', kind: '', requestedBy: '' };
    setFieldErrors({});
    setDraft(empty);
    setFilters(empty);
    setPage(1);
  };

  const updateDraft = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  };

  const createExporters = exporters.filter(
    (exporter) =>
      !exporter.permission || hasPermission(admin, exporter.permission)
  );

  const hasFilters = Object.values(filters).some(
    (value) => typeof value === 'string' && value.trim() !== ''
  );

  const handleCreated = (exportJob) => {
    setNotice(
      `${exportKindLabel(exportJob.kind)} export queued. It will become downloadable after it completes.`
    );
    router.push(`/operations/exports/${encodeURIComponent(exportJob.id)}?created=1`);
  };

  const columns = [
    {
      key: 'kind',
      header: 'Kind',
      cellClassName: 'align-top',
      render: (job) => (
        <div className="min-w-[170px] max-w-[300px]">
          <Link
            href={operationHref(job)}
            className="text-[13px] font-medium leading-[18px] text-ink underline underline-offset-4"
          >
            {exportKindLabel(job.kind)}
          </Link>
          <span className="mt-0.5 block break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {job.kind || '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (job) => <ExportStatusBadge status={job.status} />,
    },
    {
      key: 'format',
      header: 'Format',
      cellClassName: 'align-top',
      render: (job) => (
        <span className="whitespace-nowrap text-[13px]">
          {exportFormatLabel(job.format)}
        </span>
      ),
    },
    {
      key: 'requestedBy',
      header: 'Requested by',
      cellClassName: 'align-top',
      render: (job) => (
        <span className="text-[13px] leading-[18px] text-ink">
          {exportRequestedByLabel(job)}
        </span>
      ),
    },
    {
      key: 'rows',
      header: 'Rows',
      align: 'right',
      cellClassName: 'align-top',
      render: (job) => (
        <span className="whitespace-nowrap tabular-nums text-[13px]">
          {Number(job.rowCount).toLocaleString('en-US')}
        </span>
      ),
    },
    {
      key: 'fileSize',
      header: 'File size',
      align: 'right',
      cellClassName: 'align-top',
      render: (job) => (
        <span className="whitespace-nowrap tabular-nums text-[13px] text-ink-muted">
          {formatExportFileSize(job.fileSize) || '—'}
        </span>
      ),
    },
    {
      key: 'activity',
      header: 'Latest activity',
      cellClassName: 'align-top',
      render: (job) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatExportDate(
            job.finishedAt || job.startedAt || job.expiresAt
          ) || '—'}
        </span>
      ),
    },
    {
      key: 'error',
      header: 'Error',
      cellClassName: 'align-top',
      render: (job) =>
        job.error ? (
          <span
            title={job.error}
            className="block max-w-[220px] truncate text-[12px] leading-[18px] text-danger"
          >
            {job.error}
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'open',
      header: '',
      cellClassName: 'align-top',
      render: (job) => (
        <Link
          href={operationHref(job)}
          className="whitespace-nowrap text-[13px] font-medium text-ink underline underline-offset-4"
        >
          View
        </Link>
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Exports"
      description="Discover permission-filtered exporters, queue data exports and download completed files."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={jobsStatus === 'loading' || exportersStatus === 'loading'}
          onClick={refresh}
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
            href="/finance/accounting-exports"
            className="text-ink underline underline-offset-4"
          >
            Accounting exports
          </Link>
          <Link
            href="/operations/jobs"
            className="text-ink underline underline-offset-4"
          >
            Job health
          </Link>
          <span>
            Exports above the configured row limit fail rather than truncate.
          </span>
        </div>

        <ExporterCatalogue
          exporters={exporters}
          loading={exportersStatus === 'loading'}
          error={exportersError}
          onRetry={refresh}
        />

        {canCreate && createExporters.length > 0 ? (
          <CreateExportForm
            exporters={createExporters}
            onCreated={handleCreated}
            onUnauthorized={() => router.replace('/signin')}
          />
        ) : null}

        {canCreate && exportersStatus === 'ready' && createExporters.length === 0 ? (
          <InlineMessage tone="info">
            Your role can view exports but no exporter grants you creation
            permission.
          </InlineMessage>
        ) : null}

        {!canCreate ? (
          <InlineMessage tone="info">
            Your role can view exports but cannot start a new export. The{' '}
            <code className="font-mono text-[12px]">exports.create</code>{' '}
            permission is required.
          </InlineMessage>
        ) : null}

        <section className="admin-panel p-5 sm:p-6" aria-label="Export filters">
          <form onSubmit={applyDraft} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField
              id="export-filter-status"
              label="Status"
              error={fieldErrors.status}
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={draft.status}
                  onChange={(event) => updateDraft('status', event.target.value)}
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  <option value="">All statuses</option>
                  {EXPORT_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {exportStatusLabel(value)}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="export-filter-kind"
              label="Kind"
              error={fieldErrors.kind}
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={draft.kind}
                  onChange={(event) => updateDraft('kind', event.target.value)}
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  <option value="">All kinds</option>
                  {exporters.map((exporter) => (
                    <option key={exporter.kind} value={exporter.kind}>
                      {exportKindLabel(exporter.kind)}
                    </option>
                  ))}
                  {draft.kind &&
                  !exporters.some((exporter) => exporter.kind === draft.kind) ? (
                    <option value={draft.kind}>{draft.kind}</option>
                  ) : null}
                </select>
              )}
            </FormField>

            <FormField
              id="export-filter-requested-by"
              label="Requested by ID"
              error={fieldErrors.requestedBy}
              hint="Administrator ObjectId"
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={draft.requestedBy}
                  onChange={(event) =>
                    updateDraft('requestedBy', event.target.value)
                  }
                  className="admin-field font-mono"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <div className="flex flex-wrap items-end gap-3">
              <Button type="submit" size="sm">
                Apply filters
              </Button>
              {hasFilters ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={clearFilters}
                >
                  Clear filters
                </Button>
              ) : null}
            </div>
          </form>
        </section>

        <section aria-label="Export jobs">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">Export jobs</h2>
            {jobsStatus === 'ready' ? (
              <p className="text-[13px] text-ink-muted">
                <span className="tabular-nums">{totalResults}</span>{' '}
                {totalResults === 1 ? 'export' : 'exports'}
                {hasFilters ? ' match these filters' : ''}
              </p>
            ) : null}
          </div>

          <DataTable
            caption="Export jobs"
            columns={columns}
            rows={jobsStatus === 'ready' ? jobs : []}
            rowKey={(job, index) => job?.id || `export-${index}`}
            loading={jobsStatus === 'loading'}
            loadingLabel="Loading exports…"
            error={jobsStatus === 'error' ? jobsError : ''}
            errorTitle="We could not load exports."
            onRetry={refresh}
            empty={
              <EmptyState
                variant="inline"
                title={
                  hasFilters
                    ? 'No exports match these filters.'
                    : 'No exports yet.'
                }
                description={
                  hasFilters
                    ? 'Try another status, kind or requester ID.'
                    : 'Create an export from the catalogue above.'
                }
                action={
                  hasFilters ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={clearFilters}
                    >
                      Clear filters
                    </Button>
                  ) : null
                }
              />
            }
            minWidthClass="min-w-[1050px]"
          />

          {jobsStatus === 'ready' && totalPages > 1 ? (
            <Pagination
              className="mt-4"
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          ) : null}
        </section>
      </div>
    </AdminShell>
  );
}
