import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import { ApprovalStatusBadge } from '../../../components/operations/ApprovalBadges';
import {
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  InlineMessage,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  APPROVAL_PAGE_SIZE,
  APPROVAL_STATUSES,
  approvalActionLabel,
  approvalStatusLabel,
  validateApprovalListQuery,
} from '../../../lib/approvals';
import {
  formatRecoveryDateTime,
  resourceTypeLabel,
  shortId,
} from '../../../lib/recovery';
import { userDisplayName } from '../../../lib/users';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function initialFilters(query = {}) {
  const status =
    typeof query.status === 'string' && APPROVAL_STATUSES.includes(query.status)
      ? query.status
      : '';

  return {
    status,
    action: typeof query.action === 'string' ? query.action : '',
    operation: typeof query.operation === 'string' ? query.operation : '',
  };
}

function personLabel(value) {
  if (!value) return 'Unknown administrator';
  if (typeof value === 'object') return userDisplayName(value);
  return `Administrator ${shortId(value, 8)}`;
}

function ApprovalStatusChips({ value, onChange }) {
  return (
    <FilterChips
      label="Approval status"
      value={value}
      onChange={onChange}
      options={[
        { value: '', label: 'All' },
        ...APPROVAL_STATUSES.map((status) => ({
          value: status,
          label: approvalStatusLabel(status),
        })),
      ]}
    />
  );
}

export default function ApprovalsPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState(() => initialFilters(router.query));
  const [draft, setDraft] = useState(filters);
  const [fieldErrors, setFieldErrors] = useState({});
  const [page, setPage] = useState(1);
  const [approvals, setApprovals] = useState([]);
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
        limit: String(APPROVAL_PAGE_SIZE),
      });
      for (const [key, value] of Object.entries(filters)) {
        if (typeof value === 'string' && value.trim()) {
          params.set(key, value.trim());
        }
      }

      try {
        const payload = await adminRequest(
          `/api/admin/approvals?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.approvals)) {
          throw new Error('The API returned an unexpected approvals response.');
        }

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        const maxPage = Math.max(1, nextTotalPages);
        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setApprovals(payload.approvals);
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
            'We could not load approval requests. Please try again.'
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
    const validation = validateApprovalListQuery(draft);

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setPage(1);
    setFilters({
      status: validation.value.status || '',
      action: validation.value.action || '',
      operation: validation.value.operation || '',
    });
  };

  const selectStatus = (statusValue) => {
    setFieldErrors({});
    setPage(1);
    setDraft((current) => ({ ...current, status: statusValue }));
    setFilters((current) => ({ ...current, status: statusValue }));
  };

  const clearFilters = () => {
    const empty = { status: '', action: '', operation: '' };
    setFieldErrors({});
    setDraft(empty);
    setFilters(empty);
    setPage(1);
  };

  const hasFilters = Boolean(filters.status || filters.action || filters.operation);

  const columns = [
    {
      key: 'action',
      header: 'Request',
      cellClassName: 'align-top',
      render: (approval) => (
        <div className="min-w-[180px] max-w-[280px]">
          <Link
            href={`/operations/approvals/${encodeURIComponent(approval.id)}`}
            className="text-[13px] font-medium leading-[18px] text-ink underline underline-offset-4"
          >
            {approvalActionLabel(approval.action)}
          </Link>
          <span className="mt-0.5 block break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {approval.action || '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (approval) => (
        <ApprovalStatusBadge status={approval.status} />
      ),
    },
    {
      key: 'requestedBy',
      header: 'Requested by',
      cellClassName: 'align-top',
      render: (approval) => (
        <span className="text-[13px] leading-[18px] text-ink">
          {personLabel(approval.requestedBy)}
        </span>
      ),
    },
    {
      key: 'resource',
      header: 'Resource',
      cellClassName: 'align-top',
      render: (approval) => (
        <span className="text-[13px] leading-[18px] text-ink-soft">
          {resourceTypeLabel(approval.resourceType)}
        </span>
      ),
    },
    {
      key: 'votes',
      header: 'Approvals',
      cellClassName: 'align-top',
      render: (approval) => (
        <span className="whitespace-nowrap tabular-nums text-[13px]">
          {Array.isArray(approval.approvals) ? approval.approvals.length : 0} /{' '}
          {approval.requiredApprovals ?? 1}
        </span>
      ),
    },
    {
      key: 'expiresAt',
      header: 'Expires',
      cellClassName: 'align-top',
      render: (approval) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(approval.expiresAt) || '—'}
        </span>
      ),
    },
    {
      key: 'decidedAt',
      header: 'Decided',
      cellClassName: 'align-top',
      render: (approval) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(approval.decidedAt) || '—'}
        </span>
      ),
    },
    {
      key: 'open',
      header: '',
      cellClassName: 'align-top',
      render: (approval) => (
        <Link
          href={`/operations/approvals/${encodeURIComponent(approval.id)}`}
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
      title="Approvals"
      description="Review four-eyes approval requests for destructive and bulk operations, with the reason and decision history."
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
        <InlineMessage tone="info">
          Approvals are decided by a different administrator from the person who
          made the request. Approving a request queues its linked operation;
          rejecting it skips the pending work.
        </InlineMessage>

        <section className="admin-panel p-5 sm:p-6" aria-label="Approval filters">
          <ApprovalStatusChips
            value={filters.status}
            onChange={selectStatus}
          />

          <form onSubmit={applyDraft} className="mt-4 grid gap-4 sm:grid-cols-3">
            <FormField
              id="approval-filter-action"
              label="Action"
              hint="For example deletion_batches.restore"
              error={fieldErrors.action}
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
                    setFieldErrors((current) => ({ ...current, action: undefined }));
                  }}
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="approval-filter-operation"
              label="Operation ID"
              error={fieldErrors.operation}
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={draft.operation}
                  onChange={(event) => {
                    setDraft((current) => ({
                      ...current,
                      operation: event.target.value,
                    }));
                    setFieldErrors((current) => ({
                      ...current,
                      operation: undefined,
                    }));
                  }}
                  className="admin-field font-mono"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <div className="flex flex-wrap items-end gap-3 sm:justify-end">
              <Button type="submit" size="sm">
                Apply filters
              </Button>
              {hasFilters || draft.action || draft.operation ? (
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

        <section aria-label="Approval requests">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Approval requests</h2>
              <p className="mt-1 text-[13px] text-ink-muted">
                <Link
                  href="/operations/deletion-batches"
                  className="underline underline-offset-4 hover:text-ink"
                >
                  Manage deletion batches
                </Link>{' '}
                for restore and purge requests.
              </p>
            </div>
            {status === 'ready' ? (
              <p className="text-[13px] text-ink-muted">
                <span className="tabular-nums">{totalResults}</span>{' '}
                {totalResults === 1 ? 'request' : 'requests'}
                {hasFilters ? ' match these filters' : ''}
              </p>
            ) : null}
          </div>

          <DataTable
            caption="Approval requests"
            columns={columns}
            rows={status === 'ready' ? approvals : []}
            rowKey={(approval, index) => approval?.id || `approval-${index}`}
            loading={status === 'loading'}
            loadingLabel="Loading approval requests…"
            error={status === 'error' ? error : ''}
            errorTitle="We could not load approval requests."
            onRetry={refreshList}
            empty={
              <EmptyState
                variant="inline"
                title={
                  hasFilters
                    ? 'No approval requests match these filters.'
                    : 'No approval requests yet.'
                }
                description={
                  hasFilters
                    ? 'Try another status, action or operation ID.'
                    : 'Requests that need a second administrator’s decision will appear here.'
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
            minWidthClass="min-w-[1080px]"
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
