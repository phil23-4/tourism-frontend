import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import RestoreRequestActions from '../../../components/recovery/RestoreRequestActions';
import { RestoreRequestStatusBadge } from '../../../components/recovery/RecoveryBadges';
import {
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  InlineMessage,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  RESTORE_REQUEST_STATUSES,
  RESTORE_REQUEST_STATUS_LABELS,
  RESTORE_RESOURCE_TYPES,
  formatRecoveryDateTime,
  relationId,
  resourceTypeLabel,
  restoreRequestRequesterId,
  restoreRequestResourceHref,
  shortId,
} from '../../../lib/recovery';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  ...RESTORE_REQUEST_STATUSES.map((status) => ({
    value: status,
    label: RESTORE_REQUEST_STATUS_LABELS[status],
  })),
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function RestoreRequestsPage({ admin }) {
  const router = useRouter();
  const initialStatus =
    typeof router.query.status === 'string' &&
    RESTORE_REQUEST_STATUSES.includes(router.query.status)
      ? router.query.status
      : '';
  const initialResourceType =
    typeof router.query.resourceType === 'string' &&
    RESTORE_RESOURCE_TYPES.includes(router.query.resourceType)
      ? router.query.resourceType
      : '';
  const [filters, setFilters] = useState({
    status: initialStatus,
    resourceType: initialResourceType,
  });
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (router.query.notice !== 'requested') return;

    setNotice(
      'The restore request has been created and is waiting for another administrator.'
    );

    const query = {};
    if (filters.status) query.status = filters.status;
    if (filters.resourceType) query.resourceType = filters.resourceType;

    router.replace(
      { pathname: '/recovery/restore-requests', query },
      undefined,
      { shallow: true }
    );
  }, [filters.resourceType, filters.status, router]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams();

      if (filters.status) params.set('status', filters.status);
      if (filters.resourceType) {
        params.set('resourceType', filters.resourceType);
      }

      const suffix = params.toString() ? `?${params.toString()}` : '';

      try {
        const payload = await adminRequest(
          `/api/admin/restore-requests${suffix}`,
          { signal: controller.signal }
        );

        if (!active) return;

        setRequests(Array.isArray(payload?.requests) ? payload.requests : []);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load restore requests. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, reloadKey, router]);

  const clearFilters = () => {
    setNotice('');
    setFilters({ status: '', resourceType: '' });
  };

  const handleChanged = (message) => {
    setNotice(message);
    setReloadKey((key) => key + 1);
  };

  const columns = [
    {
      key: 'resource',
      header: 'Record',
      cellClassName: 'align-middle',
      render: (request) => {
        const href = restoreRequestResourceHref(request);
        const label = resourceTypeLabel(request.resourceType);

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
              title={String(request.resourceId)}
            >
              {shortId(request.resourceId, 10)}
            </p>
          </div>
        );
      },
    },
    {
      key: 'requestedBy',
      header: 'Requested by',
      cellClassName: 'align-middle',
      render: (request) => {
        const requester = request.requestedBy;
        const requesterId =
          requester && typeof requester === 'object'
            ? relationId(requester)
            : restoreRequestRequesterId(request);
        const name =
          requester && typeof requester === 'object'
            ? requester.username ||
              requester.email ||
              shortId(requesterId, 10)
            : shortId(requesterId, 10);

        return requesterId ? (
          <Link
            href={`/people/${encodeURIComponent(requesterId)}`}
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            {name || 'Person'}
          </Link>
        ) : (
          <span className="text-ink-muted">—</span>
        );
      },
    },
    {
      key: 'reason',
      header: 'Reason',
      cellClassName: 'align-top',
      render: (request) => (
        <div className="min-w-[230px] max-w-[380px]">
          <p className="text-sm leading-[22px] text-ink-soft">
            {request.reason || '—'}
          </p>
          {request.decisionReason ? (
            <p className="mt-1.5 text-[13px] leading-[18px] text-ink-muted">
              Decision: {request.decisionReason}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-middle',
      render: (request) => (
        <RestoreRequestStatusBadge status={request.status} />
      ),
    },
    {
      key: 'requestedAt',
      header: 'Requested',
      cellClassName: 'align-middle',
      render: (request) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(request.createdAt) || '—'}
        </span>
      ),
    },
    {
      key: 'decidedAt',
      header: 'Decided',
      cellClassName: 'align-middle',
      render: (request) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(request.decidedAt) || '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cellClassName: 'align-middle',
      render: (request) => (
        <RestoreRequestActions
          request={request}
          currentUserId={admin?.id}
          onChanged={handleChanged}
        />
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Restore requests"
      description="Review requests to restore deleted records. A second administrator must approve the restore."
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
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="admin-panel p-5 sm:p-6">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Request status
            </p>
            <FilterChips
              label="Filter restore requests by status"
              options={STATUS_FILTERS}
              value={filters.status}
              onChange={(value) =>
                setFilters((current) => ({ ...current, status: value }))
              }
            />
          </div>
          <FormField
            id="restore-resource-type"
            label="Record type"
            className="w-full sm:w-[260px]"
          >
            {({ id, describedBy }) => (
              <select
                id={id}
                value={filters.resourceType}
                onChange={(event) => {
                  setFilters((current) => ({
                    ...current,
                    resourceType: event.target.value,
                  }));
                }}
                className="admin-field"
                aria-describedby={describedBy}
              >
                <option value="">All record types</option>
                {RESTORE_RESOURCE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {resourceTypeLabel(type)}
                  </option>
                ))}
              </select>
            )}
          </FormField>
        </div>

        <div className="mt-5">
          <Button type="button" variant="soft" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </div>

      <div className="mt-6">
        <DataTable
          caption="Restore requests"
          columns={columns}
          rows={requests}
          loading={status === 'loading'}
          loadingLabel="Loading restore requests…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load restore requests."
          onRetry={() => setReloadKey((key) => key + 1)}
          empty={
            <EmptyState
              variant="inline"
              title="No restore requests match these filters."
              description="Try another status or record type."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[1280px]"
        />
      </div>

      {status === 'ready' ? (
        <p className="mt-4 text-sm text-ink-muted">
          <span className="tabular-nums">{requests.length}</span>{' '}
          {requests.length === 1 ? 'request' : 'requests'}. Newest first; the
          API returns up to 100.
        </p>
      ) : null}
    </AdminShell>
  );
}
