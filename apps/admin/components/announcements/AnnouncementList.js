import Link from 'next/link';
import {
  Button,
  DataTable,
  EmptyState,
} from '../ui';
import AnnouncementStatusBadge from './AnnouncementStatusBadge';
import {
  formatAnnouncementAudience,
  formatAnnouncementDateTime,
} from '../../lib/announcements-admin';

function excerpt(value, limit = 120) {
  const text = typeof value === 'string' ? value.trim() : '';

  if (text.length <= limit) return text;

  return `${text.slice(0, limit)}…`;
}

function timelineLines(announcement) {
  const lines = [];

  if (announcement.scheduledAt) {
    const value = formatAnnouncementDateTime(announcement.scheduledAt);

    if (value) lines.push(`Scheduled ${value}`);
  }

  if (announcement.sentAt) {
    const value = formatAnnouncementDateTime(announcement.sentAt);

    if (value) lines.push(`Sent ${value}`);
  }

  if (!lines.length && announcement.createdAt) {
    const value = formatAnnouncementDateTime(announcement.createdAt);

    if (value) lines.push(`Created ${value}`);
  }

  return lines;
}

export default function AnnouncementList({
  announcements = [],
  loading = false,
  error = '',
  filtered = false,
  canManage = true,
  onRetry,
  onClearFilters,
}) {
  const columns = [
    {
      key: 'title',
      header: 'Announcement',
      cellClassName: 'align-top',
      render: (announcement) => (
        <div className="min-w-[200px] max-w-[320px]">
          {canManage && announcement.id ? (
            <Link
              href={`/communications/announcements/${encodeURIComponent(
                announcement.id
              )}`}
              className="break-words font-semibold text-ink underline underline-offset-4"
            >
              {announcement.title || 'Untitled announcement'}
            </Link>
          ) : (
            <p className="break-words font-semibold text-ink">
              {announcement.title || 'Untitled announcement'}
            </p>
          )}
          {announcement.body ? (
            <p className="mt-1 line-clamp-2 text-[13px] leading-[18px] text-ink-muted">
              {excerpt(announcement.body)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (announcement) => (
        <AnnouncementStatusBadge status={announcement.status} />
      ),
    },
    {
      key: 'audience',
      header: 'Audience',
      cellClassName: 'align-top',
      render: (announcement) => {
        const roleCount = announcement.audience?.roles?.length || 0;
        const userCount = announcement.audience?.userIds?.length || 0;

        return (
          <div className="min-w-[180px] max-w-[280px]">
            <p className="text-[13px] leading-[18px] text-ink-soft">
              {formatAnnouncementAudience(announcement.audience)}
            </p>
            <p className="mt-1 text-[12px] leading-[18px] text-ink-muted tabular-nums">
              {roleCount} {roleCount === 1 ? 'role' : 'roles'} · {userCount}{' '}
              {userCount === 1 ? 'user ID' : 'user IDs'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'recipients',
      header: 'Recipients',
      cellClassName: 'align-top',
      render: (announcement) => (
        <div className="min-w-[120px] text-[13px] leading-[18px] text-ink-soft tabular-nums">
          <p>{announcement.recipientCount} recipients</p>
          <p className="mt-1 text-[12px] text-ink-muted">
            {announcement.queuedCount} queued
          </p>
        </div>
      ),
    },
    {
      key: 'timeline',
      header: 'Schedule',
      cellClassName: 'align-top',
      render: (announcement) => {
        const lines = timelineLines(announcement);

        return (
          <div className="min-w-[160px] max-w-[240px] text-[13px] leading-[18px] text-ink-soft">
            {lines.length ? (
              lines.map((line) => <p key={line}>{line}</p>)
            ) : (
              <p className="text-ink-muted">Not scheduled</p>
            )}
          </div>
        );
      },
    },
    {
      key: 'lastError',
      header: 'Last error',
      cellClassName: 'align-top',
      render: (announcement) =>
        announcement.lastError ? (
          <p
            className="min-w-[140px] max-w-[240px] break-words text-[13px] leading-[18px] text-danger"
            title={announcement.lastError}
          >
            {excerpt(announcement.lastError, 90)}
          </p>
        ) : (
          ''
        ),
    },
  ];

  if (canManage) {
    columns.push({
      key: 'actions',
      header: 'Actions',
      cellClassName: 'align-top',
      render: (announcement) => (
        <div className="min-w-[70px]">
          {announcement.id ? (
            <Link
              href={`/communications/announcements/${encodeURIComponent(
                announcement.id
              )}`}
              className="text-[13px] font-medium text-ink underline underline-offset-4"
            >
              Open
            </Link>
          ) : (
            ''
          )}
        </div>
      ),
    });
  }

  const empty = (
    <EmptyState
      variant="inline"
      title={
        filtered
          ? 'No announcements match this status.'
          : 'No announcements yet.'
      }
      description={
        filtered
          ? 'Try another status filter or clear it to see every announcement.'
          : 'Create a draft below, then preview its audience before sending.'
      }
      action={
        filtered && onClearFilters ? (
          <Button variant="secondary" size="sm" onClick={onClearFilters}>
            Clear filter
          </Button>
        ) : null
      }
    />
  );

  return (
    <DataTable
      columns={columns}
      rows={announcements}
      rowKey="id"
      loading={loading}
      loadingLabel="Loading announcements…"
      error={error}
      errorTitle="We could not load announcements."
      onRetry={onRetry}
      empty={empty}
      caption="Announcements"
      minWidthClass="min-w-[1080px]"
    />
  );
}
