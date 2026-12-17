import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  InlineMessage,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  DELETED_PAGE_SIZE,
  RESTORE_RESOURCE_TYPES,
  deletedResourceSubtitle,
  deletedResourceTitle,
  formatRecoveryDateTime,
  resourceTypeLabel,
  shortId,
} from '../../../lib/recovery';

const RESOURCE_TYPE_FILTERS = RESTORE_RESOURCE_TYPES.map((type) => ({
  value: type,
  label: resourceTypeLabel(type),
}));

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function DeletedRecordsPage({ admin }) {
  const router = useRouter();
  const initialResourceType =
    typeof router.query.resourceType === 'string' &&
    RESTORE_RESOURCE_TYPES.includes(router.query.resourceType)
      ? router.query.resourceType
      : 'destination';
  const [resourceType, setResourceType] = useState(initialResourceType);
  const [page, setPage] = useState(1);
  const [resources, setResources] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const noticeKind =
      typeof router.query.notice === 'string' ? router.query.notice : '';

    if (!noticeKind) return;

    if (noticeKind === 'anonymized') {
      setNotice(
        'The user was anonymized because their reviews were retained.'
      );
    } else if (noticeKind === 'purged') {
      const count = Math.max(1, Number(router.query.count) || 1);
      setNotice(
        `The purge removed ${count} ${count === 1 ? 'record' : 'records'}.`
      );
    }

    router.replace(
      {
        pathname: '/recovery/deleted',
        query: { resourceType },
      },
      undefined,
      { shallow: true }
    );
  }, [resourceType, router]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        resourceType,
        page: String(page),
        limit: String(DELETED_PAGE_SIZE),
      });

      try {
        const payload = await adminRequest(
          `/api/admin/restore-requests/deleted?${params.toString()}`,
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

        setResources(
          Array.isArray(payload?.resources) ? payload.resources : []
        );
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
            'We could not load deleted records. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, reloadKey, resourceType, router]);

  const columns = [
    {
      key: 'record',
      header: 'Record',
      cellClassName: 'align-middle',
      render: (resource) => {
        const title = deletedResourceTitle(resourceType, resource);
        const subtitle = deletedResourceSubtitle(resourceType, resource);

        return (
          <div className="min-w-[230px] max-w-[360px]">
            <Link
              href={`/recovery/deleted/${encodeURIComponent(
                resourceType
              )}/${encodeURIComponent(resource.id)}`}
              className="block truncate font-medium text-ink underline-offset-4 hover:underline"
              title={title}
            >
              {title || shortId(resource.id)}
            </Link>
            <p
              className="mt-1 truncate text-[13px] leading-[18px] text-ink-muted"
              title={subtitle}
            >
              {subtitle || shortId(resource.id, 10)}
            </p>
          </div>
        );
      },
    },
    {
      key: 'deletedAt',
      header: 'Deleted',
      cellClassName: 'align-middle',
      render: (resource) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(resource.deletedAt) || '—'}
        </span>
      ),
    },
    {
      key: 'deletionReason',
      header: 'Reason',
      cellClassName: 'align-top',
      render: (resource) => (
        <div className="min-w-[180px] max-w-[300px]">
          <p className="text-sm leading-[22px] text-ink-soft">
            {resource.deletionReason || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'batch',
      header: 'Deletion batch',
      cellClassName: 'align-middle',
      render: (resource) => (
        <span
          className="font-mono text-[12px] leading-[16px] text-ink-muted"
          title={resource.deletionBatchId || ''}
        >
          {resource.deletionBatchId
            ? shortId(resource.deletionBatchId, 10)
            : '—'}
        </span>
      ),
    },
    {
      key: 'state',
      header: 'State',
      cellClassName: 'align-middle',
      render: (resource) => (
        <Badge tone={resource.purgedAt ? 'neutral' : 'warning'}>
          {resource.purgedAt ? 'Anonymized' : 'Deleted'}
        </Badge>
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Deleted records"
      description="Inspect records retained after deletion. Restores are approved through restore requests; permanent purges require the retention window to elapse."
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
        <p className="mb-2 text-[13px] font-medium text-ink-soft">
          Record type
        </p>
        <FilterChips
          label="Filter deleted records by type"
          options={RESOURCE_TYPE_FILTERS}
          value={resourceType}
          onChange={(value) => {
            setPage(1);
            setNotice('');
            setResourceType(value);
          }}
        />
      </div>

      <div className="mt-6">
        <DataTable
          caption="Deleted records"
          columns={columns}
          rows={resources}
          loading={status === 'loading'}
          loadingLabel="Loading deleted records…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load deleted records."
          onRetry={() => setReloadKey((key) => key + 1)}
          empty={
            <EmptyState
              variant="inline"
              title={`No deleted ${resourceTypeLabel(
                resourceType
              ).toLowerCase()} records.`}
              description="Records appear here while they are inside the retention window."
            />
          }
          minWidthClass="min-w-[1050px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'record' : 'records'}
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
