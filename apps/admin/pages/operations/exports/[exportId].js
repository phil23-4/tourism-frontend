import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import ExportStatusBadge from '../../../components/exports/ExportStatusBadge';
import {
  Button,
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  exportDownloadUrl,
  exportErrorMessage,
  exportFilterEntries,
  exportFormatLabel,
  exportKindLabel,
  exportRequestedByLabel,
  formatExportDate,
  formatExportFileSize,
  isExportId,
  normalizeExportJob,
} from '../../../lib/exports';

function DetailItem({ label, mono = false, children }) {
  return (
    <div className="min-w-0">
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

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  const exportId = String(context.params?.exportId || '');

  if (!isExportId(exportId)) return { notFound: true };

  return {
    props: {
      ...guard.props,
      exportId,
    },
  };
}

export default function ExportDetailPage({ admin, exportId }) {
  const router = useRouter();
  const created = router.query.created === '1';
  const canDownload = hasPermission(admin, 'exports.download');
  const [job, setJob] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/exports/${encodeURIComponent(exportId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.exportJob || typeof payload.exportJob !== 'object') {
          throw new Error(
            'The server returned an unexpected export detail response.'
          );
        }

        setJob(normalizeExportJob(payload.exportJob));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.status === 404
            ? 'That export was not found. It may have been removed.'
            : exportErrorMessage(
                requestError?.errorCode,
                requestError?.message ||
                  'We could not load that export. Please try again.'
              )
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [exportId, reloadKey, router]);

  const refreshDetail = useCallback(
    () => setReloadKey((key) => key + 1),
    []
  );

  useEffect(() => {
    setDownloadError('');
  }, [job?.id]);

  const handleDownload = async () => {
    if (!job?.id || downloading) return;

    setDownloadError('');
    setDownloading(true);

    try {
      const response = await fetch(exportDownloadUrl(job.id), {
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
          await router.replace('/signin');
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
        exportErrorMessage(
          downloadFailure?.errorCode,
          downloadFailure?.message ||
            'We could not download that export. Please try again.'
        )
      );
    } finally {
      setDownloading(false);
    }
  };

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Export detail"
        description="Inspect an export job, its filters and download its completed file."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading export…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-8 w-64 max-w-full" />
            <Skeleton className="mt-4 h-4 w-48 max-w-full" />
            <div className="mt-7 grid gap-5 sm:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <div key={index}>
                  <Skeleton className="h-2.5 w-20" />
                  <Skeleton className="mt-3 h-4 w-32 max-w-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </AdminShell>
    );
  }

  if (status === 'error' || !job) {
    return (
      <AdminShell
        admin={admin}
        title="Export detail"
        description="Inspect an export job, its filters and download its completed file."
      >
        <ErrorState
          title="We could not load that export."
          description={
            error || 'The export may have been removed. Try again.'
          }
          onRetry={refreshDetail}
        >
          <Link
            href="/operations/exports"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to exports
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const requestedBy = job.requestedBy || {};
  const requesterExtra = [
    requestedBy.email && requestedBy.email !== exportRequestedByLabel(job)
      ? requestedBy.email
      : null,
    requestedBy.role || null,
  ]
    .filter(Boolean)
    .join(' · ');
  const filterEntries = exportFilterEntries(job.kind, job.filters);
  const downloadReady = job.status === 'completed';

  return (
    <AdminShell
      admin={admin}
      title="Export detail"
      description="Inspect an export job, its filters and download its completed file."
    >
      <Link
        href="/operations/exports"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to exports
      </Link>

      {created ? (
        <InlineMessage tone="success" className="mt-4">
          Export queued. Use Refresh to check progress; the Download button
          becomes available once it completes.
        </InlineMessage>
      ) : null}

      <div className="mt-6">
        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="export-detail-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="admin-eyebrow">Export job</p>
              <h2
                id="export-detail-heading"
                className="mt-2 break-words text-xl font-semibold text-ink sm:text-2xl"
              >
                {exportKindLabel(job.kind)}
              </h2>
              <p className="mt-1 break-all font-mono text-[12px] leading-[18px] text-ink-muted">
                {job.id}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <ExportStatusBadge status={job.status} />
                <span className="text-[13px] text-ink-muted">
                  {exportFormatLabel(job.format)}
                </span>
                <span className="text-[13px] text-ink-muted">
                  · {exportRequestedByLabel(job)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                loading={status === 'loading'}
                onClick={refreshDetail}
              >
                Refresh
              </Button>
              {canDownload ? (
                <Button
                  size="sm"
                  onClick={handleDownload}
                  loading={downloading}
                  disabled={!downloadReady}
                  title={
                    downloadReady
                      ? 'Download this export'
                      : 'Available once this export has completed'
                  }
                >
                  Download
                </Button>
              ) : null}
            </div>
          </div>

          {job.error ? (
            <InlineMessage tone="error" className="mt-4">
              Export failed: {job.error}
            </InlineMessage>
          ) : null}

          {job.status === 'queued' || job.status === 'processing' ? (
            <p className="mt-4 text-[13px] leading-[20px] text-ink-muted">
              Download becomes available once this export has completed. Use
              Refresh to check progress.
            </p>
          ) : null}

          {job.status === 'expired' ? (
            <p className="mt-4 text-[13px] leading-[20px] text-ink-muted">
              This export has expired. Create a new export to download it
              again.
            </p>
          ) : null}

          {!canDownload ? (
            <p className="mt-4 text-[13px] leading-[20px] text-ink-muted">
              Your role can view export jobs but not download their files.
              The <code className="font-mono">exports.download</code>{' '}
              permission is required.
            </p>
          ) : null}

          {downloadError ? (
            <InlineMessage tone="error" className="mt-4">
              {downloadError}
            </InlineMessage>
          ) : null}

          <p className="mt-4 text-[13px] leading-[20px] text-ink-muted">
            Exports that match more rows than the configured limit fail
            without truncating; narrow the filters and create a new export.
          </p>

          <dl className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <DetailItem label="Kind">
              {exportKindLabel(job.kind)}
              <span className="block break-all font-mono text-[12px] leading-[18px] text-ink-muted">
                {job.kind || '—'}
              </span>
            </DetailItem>
            <DetailItem label="Format">
              {exportFormatLabel(job.format)}
            </DetailItem>
            <DetailItem label="Status">
              <ExportStatusBadge status={job.status} />
            </DetailItem>
            <DetailItem label="Requested by">
              {exportRequestedByLabel(job)}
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
              {formatExportFileSize(job.fileSize) || '—'}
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
            <DetailItem label="Request ID" mono>
              {job.requestId || '—'}
            </DetailItem>
            <DetailItem label="Started">
              {formatExportDate(job.startedAt) || '—'}
            </DetailItem>
            <DetailItem label="Finished">
              {formatExportDate(job.finishedAt) || '—'}
            </DetailItem>
            <DetailItem label="Expires">
              {formatExportDate(job.expiresAt) || '—'}
            </DetailItem>
            <DetailItem label="Expired at">
              {formatExportDate(job.expiredAt) || '—'}
            </DetailItem>
          </dl>

          <section className="mt-6" aria-labelledby="export-filters-heading">
            <h3
              id="export-filters-heading"
              className="text-sm font-semibold text-ink"
            >
              Filters
            </h3>
            {filterEntries.length ? (
              <dl className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filterEntries.map((entry) => (
                  <DetailItem key={entry.key} label={entry.label}>
                    {entry.value}
                  </DetailItem>
                ))}
              </dl>
            ) : (
              <p className="mt-2 text-sm leading-[22px] text-ink-muted">
                No filters were applied.
              </p>
            )}
          </section>
        </section>
      </div>
    </AdminShell>
  );
}
