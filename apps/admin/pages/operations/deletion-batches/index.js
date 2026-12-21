import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import { DeletionBatchStatusBadge } from '../../../components/operations/DeletionBatchBadges';
import {
  Button,
  DataTable,
  EmptyState,
  FormField,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  DELETION_BATCH_PAGE_SIZE,
  DELETION_BATCH_RESOURCE_TYPES,
  DELETION_BATCH_STATUSES,
  deletionBatchStatusLabel,
  validateDeletionBatchListQuery,
} from '../../../lib/deletion-batches';
import {
  formatRecoveryDateTime,
  resourceTypeLabel,
  shortId,
} from '../../../lib/recovery';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function dayValue(value) {
  if (typeof value !== 'string' || !value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function initialFilters(query = {}) {
  return {
    status:
      typeof query.status === 'string' &&
      DELETION_BATCH_STATUSES.includes(query.status)
        ? query.status
        : '',
    rootResourceType:
      typeof query.rootResourceType === 'string' &&
      DELETION_BATCH_RESOURCE_TYPES.includes(query.rootResourceType)
        ? query.rootResourceType
        : '',
    actorId: typeof query.actorId === 'string' ? query.actorId : '',
    from: dayValue(query.from),
    to: dayValue(query.to),
  };
}

function toApiFilters(filters) {
  return {
    status: filters.status,
    rootResourceType: filters.rootResourceType,
    actorId: filters.actorId,
    from: filters.from ? `${filters.from}T00:00:00.000Z` : '',
    to: filters.to ? `${filters.to}T23:59:59.999Z` : '',
  };
}

export default function DeletionBatchesPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState(() => initialFilters(router.query));
  const [draft, setDraft] = useState(filters);
  const [fieldErrors, setFieldErrors] = useState({});
  const [page, setPage] = useState(1);
  const [batches, setBatches] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const apiFilters = toApiFilters(filters);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(DELETION_BATCH_PAGE_SIZE),
      });

      for (const [key, value] of Object.entries(apiFilters)) {
        if (typeof value === 'string' && value.trim()) {
          params.set(key, value.trim());
        }
      }

      try {
        const payload = await adminRequest(
          `/api/admin/deletion-batches?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.batches)) {
          throw new Error(
            'The API returned an unexpected deletion-batch response.'
          );
        }

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        const maxPage = Math.max(1, nextTotalPages);
        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setBatches(payload.batches);
        setTotalPages(nextTotalPages);
        setTotalResults(Math.max(0, Number(payload?.totalResults) || 0));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load deletion batches. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, page, reloadKey, router]);

  const refreshList = useCallback(
    () => setReloadKey((key) => key + 1),
    []
  );

  const applyDraft = (event) => {
    event.preventDefault();
    const validation = validateDeletionBatchListQuery(toApiFilters(draft));

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setPage(1);
    setFilters({
      status: validation.value.status || '',
      rootResourceType: validation.value.rootResourceType || '',
      actorId: validation.value.actorId || '',
      from: validation.value.from ? dayValue(validation.value.from) : '',
      to: validation.value.to ? dayValue(validation.value.to) : '',
    });
  };

  const clearFilters = () => {
    const empty = {
      status: '',
      rootResourceType: '',
      actorId: '',
      from: '',
      to: '',
    };
    setFieldErrors({});
    setDraft(empty);
    setFilters(empty);
    setPage(1);
  };

  const updateDraft = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  };

  const hasFilters = Object.values(filters).some(
    (value) => typeof value === 'string' && value.trim() !== ''
  );

  const columns = [
    {
      key: 'batch',
      header: 'Batch',
      cellClassName: 'align-top',
      render: (batch) => (
        <div className="min-w-[170px]">
          <Link
            href={`/operations/deletion-batches/${encodeURIComponent(batch.batchId)}`}
            className="text-[13px] font-medium leading-[18px] text-ink underline underline-offset-4"
          >
            {shortId(batch.batchId, 12) || batch.batchId}
          </Link>
          <span className="mt-0.5 block break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {batch.batchId}
          </span>
        </div>
      ),
    },
    {
      key: 'rootResource',
      header: 'Root resource',
      cellClassName: 'align-top',
      render: (batch) => (
        <div className="min-w-[130px]">
          <span className="block text-[13px] leading-[18px] text-ink">
            {resourceTypeLabel(batch.rootResourceType)}
          </span>
          <span className="mt-0.5 block font-mono text-[11px] leading-[16px] text-ink-muted">
            {shortId(batch.rootResourceId, 8) || '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (batch) => (
        <DeletionBatchStatusBadge status={batch.status} />
      ),
    },
    {
      key: 'resources',
      header: 'Resources',
      cellClassName: 'align-top',
      render: (batch) => {
        const counts = batch.resourceCounts || {};
        const total = Number(counts.total) || 0;
        const byType = Object.entries(counts.byType || {})
          .filter(([, count]) => Number(count) > 0)
          .map(([type, count]) => `${resourceTypeLabel(type)} ${count}`);

        return (
          <div className="min-w-[130px]">
            <span className="tabular-nums text-[13px] leading-[18px] text-ink">
              {total} {total === 1 ? 'resource' : 'resources'}
            </span>
            {byType.length ? (
              <span className="mt-0.5 block max-w-[220px] text-[12px] leading-[17px] text-ink-muted">
                {byType.join(' · ')}
              </span>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'actor',
      header: 'Actor',
      cellClassName: 'align-top',
      render: (batch) => (
        <span className="font-mono text-[12px] leading-[18px] text-ink-muted">
          {shortId(batch.actorId, 8) || 'System'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      cellClassName: 'align-top',
      render: (batch) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(batch.createdAt) || '—'}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      cellClassName: 'align-top',
      render: (batch) =>
        batch.reason ? (
          <span
            title={batch.reason}
            className="block max-w-[220px] truncate text-[13px] leading-[18px] text-ink-soft"
          >
            {batch.reason}
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'open',
      header: '',
      cellClassName: 'align-top',
      render: (batch) => (
        <Link
          href={`/operations/deletion-batches/${encodeURIComponent(batch.batchId)}`}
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
      title="Deletion batches"
      description="Inspect soft-deleted batches, their cascaded resources and restore or purge requests that enter approval."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={refreshList}
        >
          Refresh
        </Button>
      }
    >
      <div className="space-y-6">
        <section className="admin-panel p-5 sm:p-6" aria-label="Deletion batch filters">
          <form onSubmit={applyDraft} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField
              id="deletion-batch-filter-status"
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
                  {DELETION_BATCH_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {deletionBatchStatusLabel(value)}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="deletion-batch-filter-type"
              label="Root resource type"
              error={fieldErrors.rootResourceType}
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={draft.rootResourceType}
                  onChange={(event) =>
                    updateDraft('rootResourceType', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  <option value="">All root types</option>
                  {DELETION_BATCH_RESOURCE_TYPES.map((value) => (
                    <option key={value} value={value}>
                      {resourceTypeLabel(value)}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="deletion-batch-filter-actor"
              label="Actor ID"
              error={fieldErrors.actorId}
              hint="An administrator ObjectId"
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={draft.actorId}
                  onChange={(event) => updateDraft('actorId', event.target.value)}
                  className="admin-field font-mono"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="deletion-batch-filter-from"
              label="Deleted from"
              error={fieldErrors.from}
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="date"
                  value={draft.from}
                  onChange={(event) => updateDraft('from', event.target.value)}
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="deletion-batch-filter-to"
              label="Deleted to"
              error={fieldErrors.to}
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="date"
                  value={draft.to}
                  onChange={(event) => updateDraft('to', event.target.value)}
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <div className="flex flex-wrap items-end gap-3 lg:justify-end">
              <Button type="submit" size="sm">
                Apply filters
              </Button>
              {hasFilters ||
              Object.values(draft).some(
                (value) => typeof value === 'string' && value.trim() !== ''
              ) ? (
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

        <section aria-label="Deletion batches">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Deletion batches</h2>
              <p className="mt-1 text-[13px] text-ink-muted">
                Restore and purge actions are requested through the{' '}
                <Link
                  href="/operations/approvals"
                  className="underline underline-offset-4 hover:text-ink"
                >
                  approvals queue
                </Link>
                .
              </p>
            </div>
            {status === 'ready' ? (
              <p className="text-[13px] text-ink-muted">
                <span className="tabular-nums">{totalResults}</span>{' '}
                {totalResults === 1 ? 'batch' : 'batches'}
                {hasFilters ? ' match these filters' : ''}
              </p>
            ) : null}
          </div>

          <DataTable
            caption="Deletion batches"
            columns={columns}
            rows={status === 'ready' ? batches : []}
            rowKey={(batch, index) =>
              batch?.id || batch?.batchId || `deletion-batch-${index}`
            }
            loading={status === 'loading'}
            loadingLabel="Loading deletion batches…"
            error={status === 'error' ? error : ''}
            errorTitle="We could not load deletion batches."
            onRetry={refreshList}
            empty={
              <EmptyState
                variant="inline"
                title={
                  hasFilters
                    ? 'No deletion batches match these filters.'
                    : 'No deletion batches yet.'
                }
                description={
                  hasFilters
                    ? 'Try another status, root resource type or date range.'
                    : 'Soft-deleted content batches will appear here.'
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
            minWidthClass="min-w-[1100px]"
          />

          {status === 'ready' && totalPages > 1 ? (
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
