import { useEffect, useState } from 'react';
import { Button, InlineMessage } from '../ui';
import ExportStatusBadge from './ExportStatusBadge';
import {
  accountingExportDownloadUrl,
  accountingExportErrorMessage,
  accountingExportFilterEntries,
  accountingExportFormatLabel,
  accountingExportKindLabel,
  accountingExportRequestedByLabel,
  formatAccountingExportDate,
  formatAccountingExportFileSize,
} from '../../lib/accounting-exports';

function filenameFromContentDisposition(header) {
  if (typeof header !== 'string' || !header) return '';

  const match = /filename\s*=\s*"?([^";]+)"?/i.exec(header);

  if (!match) return '';

  const raw = match[1].trim();

  try {
    return decodeURIComponent(raw);
  } catch (error) {
    return raw;
  }
}

function DetailItem({ label, mono = false, children }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd
        className={`mt-1.5 break-words text-sm leading-[22px] text-ink ${
          mono ? 'break-all font-mono text-[12px] leading-[20px]' : ''
        }`}
      >
        {children === null || children === undefined || children === ''
          ? '—'
          : children}
      </dd>
    </div>
  );
}

function dateOrDash(value) {
  return formatAccountingExportDate(value) || '—';
}

export default function AccountingExportDetail({
  job = null,
  loading = false,
  error = '',
  canExport = false,
  onRefresh,
  onUnauthorized,
}) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  const jobId = job?.id || '';

  useEffect(() => {
    setDownloadError('');
  }, [jobId]);

  if (!job && !loading && !error) return null;

  const filterEntries = job
    ? accountingExportFilterEntries(job.kind, job.filters)
    : [];
  const requestedBy = job?.requestedBy || {};
  const requesterLabel = job ? accountingExportRequestedByLabel(job) : '';
  const requesterExtra = job
    ? [
        requestedBy.email && requestedBy.email !== requesterLabel
          ? requestedBy.email
          : null,
        requestedBy.role || null,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  const handleDownload = async () => {
    if (!job?.id) return;

    setDownloadError('');
    setDownloading(true);

    try {
      const response = await fetch(accountingExportDownloadUrl(job.id), {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      });

      if (!response.ok) {
        let payload = null;

        try {
          payload = await response.json();
        } catch (error) {
          payload = null;
        }

        if (response.status === 401) {
          onUnauthorized?.();
          return;
        }

        const downloadFailure = new Error(
          payload?.message || 'The export could not be downloaded.'
        );
        downloadFailure.status = response.status;
        downloadFailure.errorCode = payload?.errorCode;
        throw downloadFailure;
      }

      const blob = await response.blob();
      const fileName =
        filenameFromContentDisposition(
          response.headers.get('content-disposition') || ''
        ) ||
        job.fileName ||
        `${job.kind.replace(/[^a-z0-9.-]+/gi, '-')}.${job.format || 'csv'}`;
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = objectUrl;
      link.download = fileName;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (downloadFailure) {
      setDownloadError(
        accountingExportErrorMessage(
          downloadFailure?.errorCode,
          downloadFailure?.message ||
            'We could not download that export. Please try again.'
        )
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="accounting-export-detail-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="accounting-export-detail-heading"
            className="text-base font-semibold text-ink"
          >
            Export job detail
          </h2>
          {job ? (
            <p className="mt-1 break-all font-mono text-[12px] leading-[18px] text-ink-muted">
              {job.id}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onRefresh}
            loading={loading}
          >
            Refresh
          </Button>
          {job && canExport ? (
            <Button
              variant="primary"
              size="sm"
              onClick={handleDownload}
              loading={downloading}
              disabled={job.status !== 'completed'}
              title={
                job.status === 'completed'
                  ? 'Download this export'
                  : 'Available once this export has completed'
              }
            >
              Download
            </Button>
          ) : null}
        </div>
      </div>

      {error ? (
        <InlineMessage tone="error" className="mt-4">
          {error}
        </InlineMessage>
      ) : null}

      {loading && !job ? (
        <p role="status" className="mt-4 text-sm text-ink-muted">
          Loading export details…
        </p>
      ) : null}

      {job ? (
        <div className="mt-5 space-y-5">
          {job.error ? (
            <InlineMessage tone="error">
              Export failed: {job.error}
            </InlineMessage>
          ) : null}

          {job.status === 'queued' || job.status === 'processing' ? (
            <p className="text-[13px] leading-[20px] text-ink-muted">
              Download becomes available once this export has completed. Use
              Refresh to check progress.
            </p>
          ) : null}

          {job.status === 'expired' ? (
            <p className="text-[13px] leading-[20px] text-ink-muted">
              This export has expired. Create a new export to download it
              again.
            </p>
          ) : null}

          {!canExport ? (
            <p className="text-[13px] leading-[20px] text-ink-muted">
              Your role can view export jobs but not download their files.
            </p>
          ) : null}

          {downloadError ? (
            <InlineMessage tone="error">{downloadError}</InlineMessage>
          ) : null}

          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <DetailItem label="Kind">
              {accountingExportKindLabel(job.kind)}
              <span className="block break-all font-mono text-[12px] leading-[18px] text-ink-muted">
                {job.kind || '—'}
              </span>
            </DetailItem>
            <DetailItem label="Format">
              {accountingExportFormatLabel(job.format)}
            </DetailItem>
            <DetailItem label="Status">
              <ExportStatusBadge status={job.status} />
            </DetailItem>
            <DetailItem label="Requested by">
              {requesterLabel}
              {requesterExtra ? (
                <span className="block break-words text-[12px] leading-[18px] text-ink-muted">
                  {requesterExtra}
                </span>
              ) : null}
            </DetailItem>
            <DetailItem label="Rows">
              {Number(job.rowCount).toLocaleString('en-US')}
            </DetailItem>
            <DetailItem label="File size">
              {formatAccountingExportFileSize(job.fileSize) || '—'}
            </DetailItem>
            <DetailItem label="File name" mono>
              {job.fileName || '—'}
            </DetailItem>
            <DetailItem label="Content type" mono>
              {job.contentType || '—'}
            </DetailItem>
            <DetailItem label="Checksum (SHA-256)" mono>
              {job.checksum || '—'}
            </DetailItem>
            <DetailItem label="Request id" mono>
              {job.requestId || '—'}
            </DetailItem>
            <DetailItem label="Created">
              {dateOrDash(job.createdAt)}
            </DetailItem>
            <DetailItem label="Started">
              {dateOrDash(job.startedAt)}
            </DetailItem>
            <DetailItem label="Finished">
              {dateOrDash(job.finishedAt)}
            </DetailItem>
            <DetailItem label="Expires">
              {dateOrDash(job.expiresAt)}
            </DetailItem>
            <DetailItem label="Updated">
              {dateOrDash(job.updatedAt)}
            </DetailItem>
          </dl>

          <div>
            <h3 className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
              Filters
            </h3>
            {filterEntries.length === 0 ? (
              <p className="mt-2 text-sm leading-[22px] text-ink-soft">
                No filters — includes every record for this kind.
              </p>
            ) : (
              <dl className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {filterEntries.map((entry) => (
                  <DetailItem key={entry.key} label={entry.label}>
                    {entry.value}
                  </DetailItem>
                ))}
              </dl>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
