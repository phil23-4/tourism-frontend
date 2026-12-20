import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../components/AdminShell';
import {
  Button,
  DataTable,
  EmptyState,
  FormField,
  Pagination,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import { userDisplayName } from '../../lib/users';
import {
  AUDIT_ACTIONS,
  AUDIT_FILTER_RESOURCE_TYPES,
  AUDIT_PAGE_SIZE,
  auditResourceHref,
  formatRecoveryDateTime,
  resourceTypeLabel,
  shortId,
  validateAuditListQuery,
} from '../../lib/recovery';

const EMPTY_FILTERS = {
  action: '',
  resourceType: '',
  resourceId: '',
  batchId: '',
};

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function initialFilter(query, key) {
  return typeof query?.[key] === 'string' ? query[key] : '';
}

export default function AuditLogPage({ admin }) {
  const router = useRouter();
  const initial = {
    action: initialFilter(router.query, 'action'),
    resourceType:
      initialFilter(router.query, 'resourceType') &&
      AUDIT_FILTER_RESOURCE_TYPES.includes(
        initialFilter(router.query, 'resourceType')
      )
        ? initialFilter(router.query, 'resourceType')
        : '',
    resourceId: initialFilter(router.query, 'resourceId'),
    batchId: initialFilter(router.query, 'batchId'),
  };
  const [draft, setDraft] = useState(initial);
  const [filters, setFilters] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState({});
  const [page, setPage] = useState(1);
  const [events, setEvents] = useState([]);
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
        limit: String(AUDIT_PAGE_SIZE),
      });

      if (filters.action) params.set('action', filters.action);
      if (filters.resourceType) {
        params.set('resourceType', filters.resourceType);
      }
      if (filters.resourceId) params.set('resourceId', filters.resourceId);
      if (filters.batchId) params.set('batchId', filters.batchId);

      try {
        const payload = await adminRequest(
          `/api/admin/audit-events?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        const nextTotalPages = Math.max(
          0,
          Number(payload?.totalPages) || 0
        );
        const maxPage = Math.max(1, nextTotalPages);

        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setEvents(Array.isArray(payload?.events) ? payload.events : []);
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
            'We could not load the audit log. Please try again.'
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

  const updateDraft = (field, value) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const applyFilters = (event) => {
    event.preventDefault();

    const validation = validateAuditListQuery({
      ...draft,
      page: 1,
      limit: AUDIT_PAGE_SIZE,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setPage(1);
    setFilters({
      action: validation.value.action || '',
      resourceType: validation.value.resourceType || '',
      resourceId: validation.value.resourceId || '',
      batchId: validation.value.batchId || '',
    });
  };

  const clearFilters = () => {
    setDraft(EMPTY_FILTERS);
    setFieldErrors({});
    setPage(1);
    setFilters(EMPTY_FILTERS);
  };

  const filterByBatch = (batchId) => {
    const next = { ...EMPTY_FILTERS, batchId };
    setDraft(next);
    setFieldErrors({});
    setPage(1);
    setFilters(next);
  };

  const columns = [
    {
      key: 'createdAt',
      header: 'Date',
      cellClassName: 'align-top',
      render: (event) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(event.createdAt) || '—'}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      cellClassName: 'align-top',
      render: (event) => (
        <code className="inline-block max-w-[240px] break-words rounded-lg bg-surface-muted px-2 py-1 text-[12px] leading-[16px] font-medium text-ink">
          {event.action}
        </code>
      ),
    },
    {
      key: 'resource',
      header: 'Resource',
      cellClassName: 'align-top',
      render: (event) => {
        const href = auditResourceHref(event);
        const label = resourceTypeLabel(event.resourceType);

        return (
          <div className="min-w-[170px]">
            {href ? (
              <Link
                href={href}
                className="font-medium text-ink underline-offset-4 hover:underline"
              >
                {label}
              </Link>
            ) : (
              <span className="font-medium text-ink">{label}</span>
            )}
            <p
              className="mt-1 font-mono text-[12px] leading-[16px] text-ink-muted"
              title={String(event.resourceId)}
            >
              {shortId(event.resourceId, 10)}
            </p>
          </div>
        );
      },
    },
    {
      key: 'actor',
      header: 'Actor',
      cellClassName: 'align-top',
      render: (event) => {
        const actor =
          event.actor && typeof event.actor === 'object'
            ? event.actor
            : null;
        const actorId = actor?.id || event.actorId;
        const role = event.actorRole || actor?.role || '';

        return (
          <div className="min-w-[150px]">
            {actor ? (
              <Link
                href={`/people/${encodeURIComponent(actor.id)}`}
                className="font-medium text-ink underline-offset-4 hover:underline"
              >
                {userDisplayName(actor)}
              </Link>
            ) : (
              <span className="text-sm text-ink">
                {role || (actorId ? 'User' : 'System')}
              </span>
            )}
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              {[role, actorId ? shortId(actorId) : '']
                .filter(Boolean)
                .join(' · ') || '—'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'reason',
      header: 'Reason',
      cellClassName: 'align-top',
      render: (event) => (
        <div className="min-w-[170px] max-w-[300px]">
          <p className="text-sm leading-[22px] text-ink-soft">
            {event.reason || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'context',
      header: 'Context',
      cellClassName: 'align-top',
      render: (event) => {
        const hasMetadata =
          event.metadata &&
          typeof event.metadata === 'object' &&
          Object.keys(event.metadata).length > 0;

        return (
          <div className="min-w-[190px] max-w-[320px]">
            {event.batchId ? (
              <button
                type="button"
                onClick={() => filterByBatch(event.batchId)}
                className="text-left font-mono text-[12px] leading-[16px] text-ink underline-offset-4 hover:underline"
                title={event.batchId}
              >
                Batch {shortId(event.batchId, 10)}
              </button>
            ) : (
              <p className="text-[13px] leading-[18px] text-ink-muted">
                No batch
              </p>
            )}
            {event.requestId ? (
              <p
                className="mt-1 font-mono text-[12px] leading-[16px] text-ink-muted"
                title={event.requestId}
              >
                Request {shortId(event.requestId, 10)}
              </p>
            ) : null}
            {hasMetadata ? (
              <details className="mt-2">
                <summary className="cursor-pointer text-[13px] font-medium text-ink">
                  Metadata
                </summary>
                <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-surface-muted p-3 text-xs leading-[18px] text-ink-soft">
                  {JSON.stringify(event.metadata, null, 2)}
                </pre>
              </details>
            ) : null}
          </div>
        );
      },
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Audit log"
      description="Immutable record of administrator, account and finance activity."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={() => setReloadKey((key) => key + 1)}
        >
          Refresh
        </Button>
      }
    >
      <div className="admin-panel p-5 sm:p-6">
        <form onSubmit={applyFilters} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <FormField
              id="audit-action"
              label="Action"
              optional
              error={fieldErrors.action}
              hint="Exact action, e.g. content.deleted."
            >
              {({ id, describedBy, invalid }) => (
                <>
                  <input
                    id={id}
                    type="text"
                    list="audit-action-options"
                    value={draft.action}
                    onChange={(event) =>
                      updateDraft('action', event.target.value)
                    }
                    className="admin-field"
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    autoComplete="off"
                  />
                  <datalist id="audit-action-options">
                    {AUDIT_ACTIONS.map((action) => (
                      <option key={action} value={action} />
                    ))}
                  </datalist>
                </>
              )}
            </FormField>

            <FormField
              id="audit-resource-type"
              label="Resource type"
              optional
              error={fieldErrors.resourceType}
              hint="Newer resource types are shown in events; the API filter accepts the original types until its validator is updated."
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={draft.resourceType}
                  onChange={(event) =>
                    updateDraft('resourceType', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  <option value="">All resource types</option>
                  {AUDIT_FILTER_RESOURCE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {resourceTypeLabel(type)}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="audit-resource-id"
              label="Resource ID"
              optional
              error={fieldErrors.resourceId}
              hint="24-character record ID."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={draft.resourceId}
                  onChange={(event) =>
                    updateDraft('resourceId', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  autoComplete="off"
                />
              )}
            </FormField>

            <FormField
              id="audit-batch-id"
              label="Batch ID"
              optional
              error={fieldErrors.batchId}
              hint="Deletion or request batch ID."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={draft.batchId}
                  onChange={(event) =>
                    updateDraft('batchId', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  autoComplete="off"
                />
              )}
            </FormField>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">Apply filters</Button>
            <Button type="button" variant="soft" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        </form>
      </div>

      <div className="mt-6">
        <DataTable
          caption="Audit events"
          columns={columns}
          rows={events}
          loading={status === 'loading'}
          loadingLabel="Loading audit events…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load the audit log."
          onRetry={() => setReloadKey((key) => key + 1)}
          empty={
            <EmptyState
              variant="inline"
              title="No audit events match these filters."
              description="Try another action, resource type, resource ID or batch ID."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[1350px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'event' : 'events'}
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
    </AdminShell>
  );
}
