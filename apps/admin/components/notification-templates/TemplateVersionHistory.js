import Link from 'next/link';
import { DataTable, EmptyState } from '../ui';
import TemplateStatusBadge from './TemplateStatusBadge';
import {
  formatNotificationTemplateDateTime,
  notificationTemplateChannelLabel,
} from '../../lib/notification-templates';

function versionsHref(template) {
  const params = new URLSearchParams();

  if (template?.key) params.set('key', template.key);
  if (template?.channel) params.set('channel', template.channel);
  if (template?.locale) params.set('locale', template.locale);

  return `/communications/templates?${params.toString()}`;
}

export default function TemplateVersionHistory({
  template,
  versions = [],
  totalResults = 0,
  loading = false,
  error = '',
  onRetry,
}) {
  const columns = [
    {
      key: 'version',
      header: 'Version',
      cellClassName: 'align-top whitespace-nowrap',
      render: (entry) => (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/communications/templates/${encodeURIComponent(entry.id)}`}
            className="font-mono text-sm font-semibold text-ink underline underline-offset-4"
          >
            v{entry.version || '—'}
          </Link>
          {entry.id && entry.id === template?.id ? (
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              This version
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top whitespace-nowrap',
      render: (entry) => <TemplateStatusBadge status={entry.status} />,
    },
    {
      key: 'subject',
      header: 'Subject',
      cellClassName: 'align-top',
      render: (entry) => (
        <p className="min-w-[150px] max-w-[260px] break-words text-[13px] leading-[18px] text-ink-soft">
          {entry.subject || '—'}
        </p>
      ),
    },
    {
      key: 'publishedAt',
      header: 'Published',
      cellClassName: 'align-top whitespace-nowrap',
      render: (entry) => (
        <span className="text-[13px] text-ink-soft">
          {formatNotificationTemplateDateTime(entry.publishedAt)}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      cellClassName: 'align-top whitespace-nowrap',
      render: (entry) => (
        <span className="text-[13px] text-ink-soft">
          {formatNotificationTemplateDateTime(entry.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="notification-template-history-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="admin-eyebrow">Version history</p>
          <h2
            id="notification-template-history-heading"
            className="mt-1 text-lg font-semibold"
          >
            All versions for this key
          </h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
            <span className="font-mono">{template?.key || '—'}</span> ·{' '}
            {notificationTemplateChannelLabel(template?.channel)} ·{' '}
            <span className="font-mono">{template?.locale || '—'}</span>. Newest
            first. Published and archived versions are immutable.
          </p>
        </div>
        <Link
          href={versionsHref(template)}
          className="text-[13px] font-medium text-ink underline underline-offset-4"
        >
          View in template list
        </Link>
      </div>

      <div className="mt-4">
        <DataTable
          caption="Notification template version history"
          columns={columns}
          rows={versions}
          loading={loading && versions.length === 0}
          loadingLabel="Loading template version history…"
          loadingRows={3}
          error={error}
          errorTitle="We could not load the version history."
          onRetry={onRetry}
          empty={
            <EmptyState
              variant="inline"
              title="No versions found for this template."
              description="The version list may have changed. Open the template list and filter by this key."
            />
          }
          minWidthClass="min-w-[760px]"
        />
      </div>

      {totalResults > versions.length ? (
        <p className="mt-3 text-[13px] text-ink-muted">
          Showing the newest {versions.length} of {totalResults} versions.{' '}
          <Link
            href={versionsHref(template)}
            className="font-medium text-ink underline underline-offset-4"
          >
            Open the list to page through every version.
          </Link>
        </p>
      ) : null}
    </section>
  );
}
