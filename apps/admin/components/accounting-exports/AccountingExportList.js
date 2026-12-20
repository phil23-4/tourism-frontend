import { Button, DataTable, EmptyState } from '../ui';
import ExportStatusBadge from './ExportStatusBadge';
import {
  accountingExportFormatLabel,
  accountingExportKindLabel,
  accountingExportRequestedByLabel,
  formatAccountingExportDate,
  formatAccountingExportFileSize,
} from '../../lib/accounting-exports';

function DateCell({ value }) {
  return (
    <span className="block min-w-[150px] text-[13px] leading-[18px] text-ink-soft">
      {formatAccountingExportDate(value) || '—'}
    </span>
  );
}

function RequestedByCell({ job }) {
  const requestedBy = job.requestedBy || {};
  const label = accountingExportRequestedByLabel(job);
  const showEmail = requestedBy.email && requestedBy.email !== label;

  return (
    <div className="min-w-[160px] max-w-[240px]">
      <p className="text-[13px] font-medium text-ink">{label}</p>
      {showEmail ? (
        <p className="mt-0.5 break-words text-[12px] leading-[18px] text-ink-muted">
          {requestedBy.email}
        </p>
      ) : null}
      {requestedBy.role ? (
        <p className="mt-0.5 text-[12px] leading-[18px] text-ink-muted">
          {requestedBy.role}
        </p>
      ) : null}
    </div>
  );
}

export default function AccountingExportList({
  exports = [],
  loading = false,
  error = '',
  filtered = false,
  selectedId = '',
  onSelect,
  onRetry,
  onClearFilters,
}) {
  const columns = [
    {
      key: 'kind',
      header: 'Kind',
      cellClassName: 'align-top',
      render: (job) => (
        <div className="min-w-[190px] max-w-[280px]">
          <p className="text-[13px] font-semibold text-ink">
            {accountingExportKindLabel(job.kind)}
          </p>
          <p className="mt-0.5 break-all font-mono text-[12px] leading-[18px] text-ink-muted">
            {job.kind}
          </p>
          <p className="mt-1 break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {job.id}
          </p>
        </div>
      ),
    },
    {
      key: 'format',
      header: 'Format',
      cellClassName: 'align-top whitespace-nowrap',
      render: (job) => (
        <span className="text-[13px] text-ink-soft">
          {accountingExportFormatLabel(job.format)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (job) => (
        <div className="min-w-[110px]">
          <ExportStatusBadge status={job.status} />
        </div>
      ),
    },
    {
      key: 'requestedBy',
      header: 'Requested by',
      cellClassName: 'align-top',
      render: (job) => <RequestedByCell job={job} />,
    },
    {
      key: 'rowCount',
      header: 'Rows',
      align: 'right',
      cellClassName: 'align-top tabular-nums whitespace-nowrap',
      render: (job) => (
        <span className="text-[13px] text-ink-soft">
          {Number(job.rowCount).toLocaleString('en-US')}
        </span>
      ),
    },
    {
      key: 'fileSize',
      header: 'File size',
      align: 'right',
      cellClassName: 'align-top tabular-nums whitespace-nowrap',
      render: (job) => (
        <span className="text-[13px] text-ink-soft">
          {formatAccountingExportFileSize(job.fileSize) || '—'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      cellClassName: 'align-top',
      render: (job) => <DateCell value={job.createdAt} />,
    },
    {
      key: 'startedAt',
      header: 'Started',
      cellClassName: 'align-top',
      render: (job) => <DateCell value={job.startedAt} />,
    },
    {
      key: 'finishedAt',
      header: 'Finished',
      cellClassName: 'align-top',
      render: (job) => <DateCell value={job.finishedAt} />,
    },
    {
      key: 'expiresAt',
      header: 'Expires',
      cellClassName: 'align-top',
      render: (job) => <DateCell value={job.expiresAt} />,
    },
    {
      key: 'error',
      header: 'Error',
      cellClassName: 'align-top',
      render: (job) =>
        job.error ? (
          <span className="block min-w-[180px] max-w-[260px] break-words text-[12px] leading-[18px] text-danger">
            {job.error}
          </span>
        ) : null,
    },
    {
      key: 'actions',
      header: 'Actions',
      cellClassName: 'align-top',
      render: (job) => (
        <Button
          type="button"
          variant={selectedId === job.id ? 'soft' : 'secondary'}
          size="sm"
          onClick={() => onSelect?.(job.id)}
          aria-label={`View details for export ${job.id}`}
        >
          Details
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      caption="Accounting export jobs"
      columns={columns}
      rows={exports}
      rowKey={(job) => job.id}
      loading={loading}
      loadingLabel="Loading accounting export jobs…"
      error={error}
      errorTitle="We could not load accounting export jobs."
      onRetry={onRetry}
      empty={
        <EmptyState
          variant="inline"
          title={
            filtered
              ? 'No accounting exports match these filters.'
              : 'No accounting exports yet.'
          }
          description={
            filtered
              ? 'Try another status or export kind.'
              : 'Create an export above; it will appear here while it is queued and after it completes.'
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
      minWidthClass="min-w-[1750px]"
    />
  );
}
