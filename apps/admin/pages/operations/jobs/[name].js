import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import JobLockTable from '../../../components/jobs/JobLockTable';
import JobStatusBadge from '../../../components/jobs/JobStatusBadge';
import {
  Button,
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  isJobName,
  jobIntervalText,
  jobStatusLabel,
} from '../../../lib/jobs';
import { formatRecoveryDateTime } from '../../../lib/recovery';

function DetailItem({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 break-words text-sm leading-[22px] text-ink">
        {children === undefined || children === null || children === ''
          ? '—'
          : children}
      </dd>
    </div>
  );
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  const name = String(context.params?.name || '');

  if (!isJobName(name)) return { notFound: true };

  return {
    props: {
      ...guard.props,
      name,
    },
  };
}

export default function JobDetailPage({ admin, name }) {
  const router = useRouter();
  const [detail, setDetail] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/jobs/${encodeURIComponent(name)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.job || !Array.isArray(payload?.locks)) {
          throw new Error('The API returned an unexpected job health response.');
        }

        setDetail({
          job: payload.job,
          locks: payload.locks,
          checkedAt: payload.checkedAt || null,
        });
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.status === 404
            ? 'That job was not found. It may no longer be registered.'
            : requestError?.message ||
                'We could not load that job. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [name, reloadKey, router]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Job detail"
        description="Inspect a scheduled job's heartbeat state, last error, next expected run and locks."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading job…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-8 w-72 max-w-full" />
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

  if (status === 'error' || !detail) {
    return (
      <AdminShell
        admin={admin}
        title="Job detail"
        description="Inspect a scheduled job's heartbeat state, last error, next expected run and locks."
      >
        <ErrorState
          title="We could not load that job."
          description={error || 'The job may no longer be registered. Try again.'}
          onRetry={refresh}
        >
          <Link
            href="/operations/jobs"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to job health
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const job = detail.job;
  const locks = detail.locks;

  return (
    <AdminShell
      admin={admin}
      title="Job detail"
      description="Inspect a scheduled job's heartbeat state, last error, next expected run and locks."
    >
      <Link
        href="/operations/jobs"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to job health
      </Link>

      <div className="mt-6 space-y-6">
        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="job-detail-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="admin-eyebrow">Scheduled job</p>
              <h2
                id="job-detail-heading"
                className="mt-2 break-all text-xl font-semibold text-ink sm:text-2xl"
              >
                {job.name}
              </h2>
              {job.description ? (
                <p className="mt-1 text-sm leading-[22px] text-ink-soft">
                  {job.description}
                </p>
              ) : null}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <JobStatusBadge status={job.status} />
                {job.overdue ? (
                  <span className="text-[13px] text-ink-muted">Overdue</span>
                ) : null}
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              loading={status === 'loading'}
              onClick={refresh}
            >
              Refresh
            </Button>
          </div>

          {detail.checkedAt ? (
            <p className="mt-3 text-[13px] leading-[18px] text-ink-muted">
              Checked {formatRecoveryDateTime(detail.checkedAt) || '—'}.
            </p>
          ) : null}

          {job.status === 'degraded' ? (
            <InlineMessage tone="warning" className="mt-4">
              The latest error is newer than the last success. Investigate the
              error before the next run.
            </InlineMessage>
          ) : null}

          {job.status === 'stale' ? (
            <InlineMessage tone="warning" className="mt-4">
              The last success is older than twice the expected interval. The
              worker may be stuck or not scheduled.
            </InlineMessage>
          ) : null}

          {job.status === 'never_run' ? (
            <InlineMessage tone="info" className="mt-4">
              No heartbeat has been recorded for this job yet.
            </InlineMessage>
          ) : null}

          {job.status === 'running' ? (
            <InlineMessage tone="info" className="mt-4">
              A worker currently holds an active lock for this job.
            </InlineMessage>
          ) : null}

          {job.lastError ? (
            <InlineMessage tone="error" className="mt-4">
              {job.lastError}
            </InlineMessage>
          ) : null}

          <dl className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <DetailItem label="Name">
              <span className="break-all font-mono text-[12px]">
                {job.name}
              </span>
            </DetailItem>
            <DetailItem label="Expected interval">
              {jobIntervalText(job.expectedIntervalSeconds)}
              {job.expectedIntervalSeconds ? (
                <span className="block text-[12px] leading-[18px] text-ink-muted">
                  {job.expectedIntervalSeconds}s
                </span>
              ) : null}
            </DetailItem>
            <DetailItem label="Last success">
              {formatRecoveryDateTime(job.lastSuccessAt) || '—'}
            </DetailItem>
            <DetailItem label="Last error at">
              {formatRecoveryDateTime(job.lastErrorAt) || '—'}
            </DetailItem>
            <DetailItem label="Next expected">
              {formatRecoveryDateTime(job.nextExpectedAt) || '—'}
            </DetailItem>
            <DetailItem label="Overdue">
              {job.overdue ? 'Yes' : 'No'}
            </DetailItem>
            <DetailItem label="Status">
              {jobStatusLabel(job.status)}
            </DetailItem>
            <DetailItem label="Active lock">
              {job.lock?.active
                ? 'Yes'
                : job.lock
                  ? 'Expired'
                  : 'None'}
            </DetailItem>
          </dl>

          {job.lastRunAt ||
          Number.isFinite(Number(job.itemsChecked)) ||
          job.lastRunSummary ? (
            <div className="mt-6 border-t border-line-soft pt-6">
              <h3 className="text-sm font-semibold text-ink">
                Latest recorded run
              </h3>
              <dl className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <DetailItem label="Run at">
                  {formatRecoveryDateTime(job.lastRunAt) || '—'}
                </DetailItem>
                <DetailItem label="Run status">
                  {job.lastRunStatus || '—'}
                </DetailItem>
                <DetailItem label="Items checked">
                  {job.itemsChecked ?? '—'}
                </DetailItem>
                <DetailItem label="Items succeeded">
                  {job.itemsSucceeded ?? '—'}
                </DetailItem>
                <DetailItem label="Items failed">
                  {job.itemsFailed ?? '—'}
                </DetailItem>
                <DetailItem label="Stale work">
                  {job.staleWorkCount ?? '—'}
                </DetailItem>
              </dl>
              {job.lastRunSummary ? (
                <details className="mt-4">
                  <summary className="cursor-pointer text-[13px] font-medium text-ink">
                    Run summary
                  </summary>
                  <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-surface-muted p-3 text-xs leading-[18px] text-ink-soft">
                    {typeof job.lastRunSummary === 'string'
                      ? job.lastRunSummary
                      : JSON.stringify(job.lastRunSummary, null, 2)}
                  </pre>
                </details>
              ) : null}
            </div>
          ) : null}
        </section>

        <section aria-label="Job locks">
          <div className="mb-3">
            <h2 className="text-lg font-semibold">Job locks</h2>
            <p className="mt-1 text-[13px] text-ink-muted">
              Lock holders and expiry times reported for this job. Expired locks
              are reported inactive until MongoDB removes them.
            </p>
          </div>
          <JobLockTable locks={locks} />
        </section>
      </div>
    </AdminShell>
  );
}
