import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import AnnouncementForm from '../../../components/announcements/AnnouncementForm';
import AnnouncementList from '../../../components/announcements/AnnouncementList';
import {
  FilterChips,
  InlineMessage,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  ANNOUNCEMENT_PAGE_SIZE,
  ANNOUNCEMENT_STATUSES,
  ANNOUNCEMENT_STATUS_LABELS,
  buildAnnouncementListQuery,
  normalizeAnnouncement,
} from '../../../lib/announcements-admin';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  ...ANNOUNCEMENT_STATUSES.map((status) => ({
    value: status,
    label: ANNOUNCEMENT_STATUS_LABELS[status],
  })),
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function AnnouncementsPage({ admin }) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'announcements.manage');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [announcements, setAnnouncements] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!canManage) {
      setAnnouncements([]);
      setTotalPages(0);
      setTotalResults(0);
      setError('');
      setStatus('ready');
      return undefined;
    }

    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const query = buildAnnouncementListQuery({
        page,
        limit: ANNOUNCEMENT_PAGE_SIZE,
        status: statusFilter,
      });

      try {
        const payload = await adminRequest(
          `/api/admin/announcements?${query}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.announcements)) {
          throw new Error(
            'The API returned an unexpected announcement list response.'
          );
        }

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        const maxPage = Math.max(1, nextTotalPages);

        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setAnnouncements(payload.announcements.map(normalizeAnnouncement));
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
            'We could not load announcements. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [canManage, page, reloadKey, router, statusFilter]);

  const handleCreated = (created) => {
    setNotice('');

    if (created?.id) {
      router.push(
        `/communications/announcements/${encodeURIComponent(
          created.id
        )}?notice=created`
      );
      return;
    }

    setNotice('Announcement draft created.');
    setReloadKey((key) => key + 1);
  };

  const clearStatusFilter = () => {
    setPage(1);
    setStatusFilter('');
  };

  return (
    <AdminShell
      admin={admin}
      title="Announcements"
      description="Create, preview and send email announcements to users who opted in to marketing notifications."
    >
      <div className="space-y-6">
        {notice ? <InlineMessage tone="success">{notice}</InlineMessage> : null}

        {!canManage ? (
          <InlineMessage tone="info">
            Your account needs the <span className="font-medium">announcements.manage</span>{' '}
            permission to list, preview or change announcements.
          </InlineMessage>
        ) : (
          <>
            <section
              className="admin-panel p-5 sm:p-6"
              aria-labelledby="announcement-list-heading"
            >
              <p className="admin-eyebrow">Communications</p>
              <h2
                id="announcement-list-heading"
                className="mt-1 text-lg font-semibold"
              >
                Announcement history
              </h2>
              <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
                Newest first. The status reflects the worker: scheduled
                announcements move to sending and then sent in the background.
              </p>

              <div className="mt-4">
                <p className="mb-2 text-[13px] font-medium text-ink-soft">
                  Status
                </p>
                <FilterChips
                  label="Filter announcements by status"
                  options={STATUS_FILTERS}
                  value={statusFilter}
                  onChange={(value) => {
                    setPage(1);
                    setStatusFilter(value);
                  }}
                />
              </div>

              <div className="mt-5">
                <AnnouncementList
                  announcements={announcements}
                  loading={status === 'loading'}
                  error={status === 'error' ? error : ''}
                  filtered={Boolean(statusFilter)}
                  canManage={canManage}
                  onRetry={() => setReloadKey((key) => key + 1)}
                  onClearFilters={clearStatusFilter}
                />
              </div>

              {status === 'ready' ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-ink-muted">
                    <span className="tabular-nums">{totalResults}</span>{' '}
                    {totalResults === 1 ? 'announcement' : 'announcements'}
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

            <AnnouncementForm mode="create" onSaved={handleCreated} />
          </>
        )}
      </div>
    </AdminShell>
  );
}
