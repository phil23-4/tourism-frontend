import Link from 'next/link';
import { Button, DataTable, EmptyState } from '../ui';
import TemplateStatusBadge from './TemplateStatusBadge';
import {
  formatNotificationTemplateDateTime,
  notificationTemplateChannelLabel,
} from '../../lib/notification-templates';

const LINK_CLASS =
  'text-[13px] font-medium text-ink underline underline-offset-4';
const ACTION_BUTTON_CLASS = `${LINK_CLASS} disabled:cursor-not-allowed disabled:opacity-50`;

export default function TemplateList({
  templates = [],
  loading = false,
  error = '',
  filtered = false,
  busy = false,
  onRetry,
  onShowVersions,
  onClearFilters,
}) {
  const columns = [
    {
      key: 'key',
      header: 'Key',
      cellClassName: 'align-top',
      render: (template) => (
        <div className="min-w-[180px] max-w-[280px]">
          <Link
            href={`/communications/templates/${encodeURIComponent(
              template.id
            )}`}
            className="break-words font-mono text-sm font-semibold text-ink underline underline-offset-4"
          >
            {template.key || '—'}
          </Link>
        </div>
      ),
    },
    {
      key: 'channel',
      header: 'Channel',
      cellClassName: 'align-top whitespace-nowrap',
      render: (template) => notificationTemplateChannelLabel(template.channel),
    },
    {
      key: 'locale',
      header: 'Locale',
      cellClassName: 'align-top whitespace-nowrap',
      render: (template) => (
        <span className="font-mono text-[13px]">{template.locale || '—'}</span>
      ),
    },
    {
      key: 'version',
      header: 'Version',
      cellClassName: 'align-top whitespace-nowrap tabular-nums',
      render: (template) => `v${template.version || '—'}`,
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top whitespace-nowrap',
      render: (template) => (
        <TemplateStatusBadge status={template.status} />
      ),
    },
    {
      key: 'subject',
      header: 'Subject',
      cellClassName: 'align-top',
      render: (template) => (
        <p className="min-w-[170px] max-w-[300px] break-words text-[13px] leading-[18px] text-ink-soft">
          {template.subject || '—'}
        </p>
      ),
    },
    {
      key: 'publishedAt',
      header: 'Published',
      cellClassName: 'align-top whitespace-nowrap',
      render: (template) => (
        <span className="text-[13px] text-ink-soft">
          {formatNotificationTemplateDateTime(template.publishedAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      cellClassName: 'align-top',
      render: (template) => (
        <div className="flex min-w-[130px] flex-wrap gap-x-3 gap-y-1">
          <Link
            href={`/communications/templates/${encodeURIComponent(
              template.id
            )}`}
            className={LINK_CLASS}
          >
            Open
          </Link>
          {onShowVersions ? (
            <button
              type="button"
              className={ACTION_BUTTON_CLASS}
              disabled={busy}
              onClick={() => onShowVersions?.(template)}
              aria-label={`Show versions for ${template.key} (${template.channel}, ${template.locale})`}
            >
              Versions
            </button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <DataTable
      caption="Notification templates"
      columns={columns}
      rows={templates}
      loading={loading}
      loadingLabel="Loading notification templates…"
      error={error}
      errorTitle="We could not load notification templates."
      onRetry={onRetry}
      empty={
        <EmptyState
          variant="inline"
          title={
            filtered
              ? 'No notification templates match these filters.'
              : 'No notification templates yet.'
          }
          description={
            filtered
              ? 'Try a different key, channel, locale or status. The key filter is an exact match.'
              : 'Create the first draft to define an email, SMS or WhatsApp message.'
          }
          action={
            filtered && onClearFilters ? (
              <Button variant="secondary" size="sm" onClick={onClearFilters}>
                Clear filters
              </Button>
            ) : null
          }
        />
      }
      minWidthClass="min-w-[1080px]"
    />
  );
}
