import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import NotificationOutboxFilters from '../../../components/notification-outbox/NotificationOutboxFilters';
import NotificationStatusBadge from '../../../components/notification-outbox/NotificationStatusBadge';
import NotificationStatusSummary from '../../../components/notification-outbox/NotificationStatusSummary';
import {
  Button,
  DataTable,
  EmptyState,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  EMPTY_NOTIFICATION_FILTERS,
  NOTIFICATION_FILTER_KEYS,
  NOTIFICATION_OUTBOX_PAGE_SIZE,
  formatNotificationDateTime,
  normalizeNotificationSummary,
  notificationChannelLabel,
  notificationDateFilterToIso,
  notificationFiltersFromQuery,
  notificationTypeLabel,
} from '../../../lib/notification-outbox';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function notificationDetailHref(notification) {
  return `/communications/notifications/${encodeURIComponent(
    notification.id
  )}`;
}

export default function NotificationOutboxPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState(() =>
    notificationFiltersFromQuery(router.query)
  );
  const [page, setPage] = useState(1);
  const [notifications, setNotifications] = useState([]);
  const [summary, setSummary] = useState(() =>
    normalizeNotificationSummary(null)
  );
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
        limit: String(NOTIFICATION_OUTBOX_PAGE_SIZE),
      });

      for (const key of NOTIFICATION_FILTER_KEYS) {
        if (key === 'from' || key === 'to') continue;
        const value =
          typeof filters[key] === 'string' ? filters[key].trim() : '';

        if (value) params.set(key, value);
      }

      for (const key of ['from', 'to']) {
        const iso = notificationDateFilterToIso(filters[key]);

        if (iso) params.set(key, iso);
      }

      try {
        const payload = await adminRequest(
          `/api/admin/notification-outbox?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        const maxPage = Math.max(1, nextTotalPages);

        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        if (!Array.isArray(payload?.notifications)) {
          throw new Error(
            'The API returned an unexpected notification list response.'
          );
        }

        setNotifications(payload.notifications);
        setSummary(normalizeNotificationSummary(payload.summary));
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
            'We could not load notifications. Please try again.'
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

  const refreshList = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  const applyFilters = useCallback((next) => {
    setPage(1);
    setFilters(next);
  }, []);

  const selectStatus = useCallback((nextStatus) => {
    setPage(1);
    setFilters((current) => ({ ...current, status: nextStatus || '' }));
  }, []);

  const hasFilters = NOTIFICATION_FILTER_KEYS.some((key) => {
    const value = filters[key];
    return typeof value === 'string' ? value.trim() !== '' : Boolean(value);
  });

  const columns = [
    {
      key: 'type',
      header: 'Type',
      cellClassName: 'align-top',
      render: (notification) => (
        <div className="min-w-[170px] max-w-[250px]">
          <Link
            href={notificationDetailHref(notification)}
            className="text-[13px] font-medium leading-[18px] text-ink underline underline-offset-4"
          >
            {notificationTypeLabel(notification.type)}
          </Link>
          <span className="mt-0.5 block break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {notification.type || '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'recipient',
      header: 'Recipient',
      cellClassName: 'align-top',
      render: (notification) => (
        <span className="block max-w-[220px] break-all text-[13px] leading-[18px] text-ink">
          {notification.recipient || '—'}
        </span>
      ),
    },
    {
      key: 'channel',
      header: 'Channel',
      cellClassName: 'align-top',
      render: (notification) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px]">
          {notificationChannelLabel(notification.channel)}
        </span>
      ),
    },
    {
      key: 'template',
      header: 'Template',
      cellClassName: 'align-top',
      render: (notification) => (
        <span className="block max-w-[190px] break-all font-mono text-[12px] leading-[18px] text-ink-soft">
          {notification.template || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (notification) => (
        <NotificationStatusBadge status={notification.status} />
      ),
    },
    {
      key: 'attempts',
      header: 'Attempts',
      align: 'right',
      cellClassName: 'align-top',
      render: (notification) => (
        <span className="whitespace-nowrap tabular-nums">
          {notification.attempts} /{' '}
          {notification.maxAttempts === null ? '—' : notification.maxAttempts}
        </span>
      ),
    },
    {
      key: 'retryCount',
      header: 'Retries',
      align: 'right',
      cellClassName: 'align-top',
      render: (notification) => (
        <span className="tabular-nums">{notification.retryCount}</span>
      ),
    },
    {
      key: 'nextAttemptAt',
      header: 'Next attempt',
      cellClassName: 'align-top',
      render: (notification) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatNotificationDateTime(notification.nextAttemptAt)}
        </span>
      ),
    },
    {
      key: 'sentAt',
      header: 'Sent at',
      cellClassName: 'align-top',
      render: (notification) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatNotificationDateTime(notification.sentAt)}
        </span>
      ),
    },
    {
      key: 'lastError',
      header: 'Last error',
      cellClassName: 'align-top',
      render: (notification) =>
        notification.lastError ? (
          <span
            title={notification.lastError}
            className="block max-w-[220px] truncate text-[13px] leading-[18px] text-danger"
          >
            {notification.lastError}
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'open',
      header: '',
      cellClassName: 'align-top',
      render: (notification) => (
        <Link
          href={notificationDetailHref(notification)}
          className="whitespace-nowrap text-[13px] font-medium text-ink underline underline-offset-4"
        >
          View
          <span className="sr-only">
            {' '}
            notification {notificationTypeLabel(notification.type)}
          </span>
        </Link>
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Notification outbox"
      description="Inspect outgoing notifications, filter delivery attempts and follow failed deliveries."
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
        <NotificationStatusSummary
          summary={summary}
          value={filters.status}
          onSelect={selectStatus}
          loading={status === 'loading'}
        />

        <NotificationOutboxFilters
          value={filters}
          onApply={applyFilters}
          loading={status === 'loading'}
        />

        <section aria-label="Notifications">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">Outbox records</h2>
            {status === 'ready' ? (
              <p className="text-[13px] text-ink-muted">
                <span className="tabular-nums">{totalResults}</span>{' '}
                {totalResults === 1 ? 'notification' : 'notifications'}
                {hasFilters ? ' match these filters' : ''}
              </p>
            ) : null}
          </div>

          <DataTable
            caption="Notification outbox"
            columns={columns}
            rows={status === 'ready' ? notifications : []}
            rowKey={(notification, index) =>
              notification?.id || `notification-${index}`
            }
            loading={status === 'loading'}
            loadingLabel="Loading notifications…"
            error={status === 'error' ? error : ''}
            errorTitle="We could not load notifications."
            onRetry={refreshList}
            empty={
              <EmptyState
                variant="inline"
                title={
                  hasFilters
                    ? 'No notifications match these filters.'
                    : 'No notifications have been queued yet.'
                }
                description={
                  hasFilters
                    ? 'Try a different status, type, channel or date range.'
                    : 'Outgoing booking, support and system notifications will appear here.'
                }
                action={
                  hasFilters ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => applyFilters(EMPTY_NOTIFICATION_FILTERS)}
                    >
                      Clear filters
                    </Button>
                  ) : null
                }
              />
            }
            minWidthClass="min-w-[1500px]"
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
