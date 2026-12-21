import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import { ApprovalStatusBadge } from '../../../components/operations/ApprovalBadges';
import { BulkOperationStatusBadge } from '../../../components/operations/BulkOperationBadges';
import {
  Button,
  DataTable,
  EmptyState,
  FormField,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  BULK_OPERATION_PAGE_SIZE,
  BULK_OPERATION_STATUSES,
  bulkOperationActionLabel,
  bulkOperationStatusLabel,
  validateBulkOperationListQuery,
} from '../../../lib/bulk-operations';
import {
  formatRecoveryDateTime,
  shortId,
} from '../../../lib/recovery';
import { userDisplayName } from '../../../lib/users';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function initialFilters(query = {}) {
  return {
    status:
      typeof query.status === 'string' &&
      BULK_OPERATION_STATUSES.includes(query.status)
        ? query.status
        : '',
    action: typeof query.action === 'string' ? query.action : '',
    requestedBy:
      typeof query.requestedBy === 'string' ? query.requestedBy : '',
  };
}

function personLabel(value) {
  if (!value) return 'Unknown administrator';
  if (typeof value === 'object') return userDisplayName(value);
  return `Administrator ${shortId(value, 8)}`;
}

function operationHref(operation) {
  return `/operations/bulk-operations/${encodeURIComponent(operation.id)}`;
}

export default function BulkOperationsPage({ admin }) {
  const router = useRouter();
  const canCreate = hasPermission(admin, 'operations.create');
  const [filters, setFilters] = useState(() => initialFilters(router.query));
  const [draft, setDraft] = useState(filters);
  const [fieldErrors, setFieldErrors] = useState({});
  const [page, setPage] = useState(1);
  const [operations, setOperations] = useState([]);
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

      const params = new URLSearchParams({
        page: String(page),
        limit: String(BULK_OPERATION_PAGE_SIZE),
      });
      for (const [key, value] of Object.entries(filters)) {
        if (typeof value === 'string' && value.trim()) {
          params.set(key, value.trim());
        }
      }

      try {
        const payload = await adminRequest(
          `/api/admin/bulk-operations?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.operations)) {
          throw new Error('The API returned an unexpected bulk operation list response.');
        }

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        const maxPage = Math.max(1, nextTotalPages);
        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setOperations(payload.operations);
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
            'We could not load bulk operations. Please try again.'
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
    const validation = validateBulkOperationListQuery(draft);

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setPage(1);
    setFilters({
      status: validation.value.status || '',
      action: validation.value.action || '',
      requestedBy: validation.value.requestedBy || '',
    });
  };

  const clearFilters = () => {
    const empty = { status: '', action: '', requestedBy: '' };
    setFieldErrors({});
    setDraft(empty);
    setFilters(empty);
    setPage(1);
  };

  const hasFilters = Object.values(filters).some(
    (value) => typeof value === 'string' && value.trim() !== ''
  );

  const columns = [
    {
      key: 'action',
      header: 'Action',
      cellClassName: 'align-top',
      render: (operation) => (
        <div className="min-w-[180px] max-w-[300px]">
          <Link
            href={operationHref(operation)}
            className="text-[13px] font-medium leading-[18px] text-ink underline underline-offset-4"
          >
            {bulkOperationActionLabel(operation.action)}
          </Link>
          <span className="mt-0.5 block break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {operation.action || '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (operation) => (
        <BulkOperationStatusBadge status={operation.status} />
      ),
    },
    {
      key: 'requestedBy',
      header: 'Requested by',
      cellClassName: 'align-top',
      render: (operation) => (
        <span className="text-[13px] leading-[18px] text-ink">
          {personLabel(operation.requestedBy)}
        </span>
      ),
    },
    {
      key: 'progress',
      header: 'Progress',
      cellClassName: 'align-top',
      render: (operation) => {
        const total = Number(operation.totalItems) || 0;
        const processed = Number(operation.processedItems) || 0;
        const succeeded = Number(operation.succeededItems) || 0;
        const failed = Number(operation.failedItems) || 0;
        const skipped = Number(operation.skippedItems) || 0;

        return (
          <div className="min-w-[120px]">
            <span className="tabular-nums text-[13px] leading-[18px] text-ink">
              {processed} / {total} processed
            </span>
            <span className="mt-0.5 block text-[12px] leading-[17px] text-ink-muted">
              {succeeded} succeeded
              {failed || skipped
                ? ` · ${failed} failed · ${skipped} skipped`
                : ''}
            </span>
          </div>
        );
      },
    },
    {
      key: 'approval',
      header: 'Approval',
      cellClassName: 'align-top',
      render: (operation) =>
        operation.approval && operation.approval.id ? (
          <Link
            href={`/operations/approvals/${encodeURIComponent(
              operation.approval.id
            )}`}
            className="inline-flex"
          >
            <ApprovalStatusBadge
              status={operation.approval.status || 'pending'}
            />
          </Link>
        ) : operation.requiresApproval ? (
          <span className="text-[13px] leading-[18px] text-ink-muted">
            Required
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'activity',
      header: 'Latest activity',
      cellClassName: 'align-top',
      render: (operation) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(
            operation.finishedAt ||
              operation.startedAt ||
              operation.approvedAt
          ) || '—'}
        </span>
      ),
    },
    {
      key: 'open',
      header: '',
      cellClassName: 'align-top',
      render: (operation) => (
        <Link
          href={operationHref(operation)}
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
      title="Bulk operations"
      description="Inspect schema-driven bulk actions, their per-item progress and their approval state."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={status === 'loading'}
            onClick={refreshList}
          >
            Refresh
          </Button>
          {canCreate ? (
            <Link
              href="/operations/bulk-operations/new"
              className="btn admin-btn admin-btn-accent h-9 px-4 text-[13px]"
            >
              New bulk operation
            </Link>
          ) : null}
        </div>
      }
    >
      <div className="space-y-6">
        <section className="admin-panel p-5 sm:p-6" aria-label="Bulk operation filters">
          <form onSubmit={applyDraft} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField
              id="bulk-operation-filter-status"
              label="Status"
              error={fieldErrors.status}
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={draft.status}
                  onChange={(event) => {
                    setDraft((current) => ({
                      ...current,
                      status: event.target.value,
                    }));
                    setFieldErrors((current) => ({
                      ...current,
                      status: undefined,
                    }));
                  }}
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  <option value="">All statuses</option>
                  {BULK_OPERATION_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {bulkOperationStatusLabel(value)}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="bulk-operation-filter-action"
              label="Action"
              error={fieldErrors.action}
              hint="For example deletion_batches.restore"
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  maxLength="100"
                  value={draft.action}
                  onChange={(event) => {
                    setDraft((current) => ({
                      ...current,
                      action: event.target.value,
                    }));
                    setFieldErrors((current) => ({
                      ...current,
                      action: undefined,
                    }));
                  }}
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="bulk-operation-filter-requested-by"
              label="Requested by ID"
              error={fieldErrors.requestedBy}
              hint="An administrator ObjectId"
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={draft.requestedBy}
                  onChange={(event) => {
                    setDraft((current) => ({
                      ...current,
                      requestedBy: event.target.value,
                    }));
                    setFieldErrors((current) => ({
                      ...current,
                      requestedBy: undefined,
                    }));
                  }}
                  className="admin-field font-mono"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <div className="flex flex-wrap items-end gap-3 sm:col-span-2 lg:col-span-3 lg:justify-end">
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

        <section aria-label="Bulk operations">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Operations</h2>
              <p className="mt-1 text-[13px] text-ink-muted">
                Approvals routed through the{' '}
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
                {totalResults === 1 ? 'operation' : 'operations'}
                {hasFilters ? ' match these filters' : ''}
              </p>
            ) : null}
          </div>

          <DataTable
            caption="Bulk operations"
            columns={columns}
            rows={status === 'ready' ? operations : []}
            rowKey={(operation, index) =>
              operation?.id || `bulk-operation-${index}`
            }
            loading={status === 'loading'}
            loadingLabel="Loading bulk operations…"
            error={status === 'error' ? error : ''}
            errorTitle="We could not load bulk operations."
            onRetry={refreshList}
            empty={
              <EmptyState
                variant="inline"
                title={
                  hasFilters
                    ? 'No bulk operations match these filters.'
                    : 'No bulk operations yet.'
                }
                description={
                  hasFilters
                    ? 'Try another status, action or requester ID.'
                    : 'Start a schema-driven operation from the action catalogue.'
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
                  ) : canCreate ? (
                    <Link
                      href="/operations/bulk-operations/new"
                      className="btn admin-btn admin-btn-accent h-9 px-4 text-[13px]"
                    >
                      New bulk operation
                    </Link>
                  ) : null
                }
              />
            }
            minWidthClass="min-w-[1020px]"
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
