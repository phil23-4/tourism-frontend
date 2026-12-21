import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import JobLockTable from '../../../components/jobs/JobLockTable';
import JobStatusBadge from '../../../components/jobs/JobStatusBadge';
import {
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  JOB_STATUSES,
  jobIntervalText,
  jobStatusLabel,
} from '../../../lib/jobs';
import { formatRecoveryDateTime } from '../../../lib/recovery';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function initialStatus(query = {}) {
  return typeof query.status === 'string' && JOB_STATUSES.includes(query.status)
    ? query.status
    : '';
}

export default function JobsPage({ admin }) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState(() =>
    initialStatus(router.query)
  );
  const [jobs, setJobs] = useState([]);
  const [locks, setLocks] = useState([]);
  const [summary, setSummary] = useState({});
  const [checkedAt, setCheckedAt] = useState('');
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
        const params = statusFilter
          ? `?status=${encodeURIComponent(statusFilter)}`
          : '';
        const payload = await adminRequest(`/api/admin/jobs${params}`, {
          signal: controller.signal,
        });

        if (!active) return;

        if (!Array.isArray(payload?.jobs) || !Array.isArray(payload?.locks)) {
          throw new Error('The API returned an unexpected job health response.');
        }

        setJobs(payload.jobs);
        setLocks(payload.locks);
        setSummary(
          payload.summary && typeof payload.summary === 'object'
            ? payload.summary
            : {}
        );
        setCheckedAt(payload.checkedAt || '');
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load job health. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, router, statusFilter]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  const totalJobCount = JOB_STATUSES.reduce(
    (total, value) => total + Number(summary?.[value] || 0),
    0
  );
  const statusOptions = [
    { value: '', label: 'All', count: totalJobCount },
    ...JOB_STATUSES.map((value) => ({
      value,
      label: jobStatusLabel(value),
      count: Number(summary?.[value] || 0),
    })),
  ];

  const columns = [
    {
      key: 'name',
      header: 'Job',
      cellClassName: 'align-top',
      render: (job) => (
        <div className="min-w-[190px] max-w-[320px]">
          <Link
            href={`/operations/jobs/${encodeURIComponent(job.name)}`}
            className="break-all font-mono text-[12px] font-medium leading-[18px] text-ink underline underline-offset-4"
          >
            {job.name}
          </Link>
          {job.description ? (
            <span className="mt-1 block text-[12px] leading-[17px] text-ink-muted">
              {job.description}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (job) => <JobStatusBadge status={job.status} />,
    },
    {
      key: 'interval',
      header: 'Expected interval',
      cellClassName: 'align-top',
      render: (job) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-soft">
          {jobIntervalText(job.expectedIntervalSeconds)}
        </span>
      ),
    },
    {
      key: 'lastSuccessAt',
      header: 'Last success',
      cellClassName: 'align-top',
      render: (job) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(job.lastSuccessAt) || '—'}
        </span>
      ),
    },
    {
      key: 'lastError',
      header: 'Last error',
      cellClassName: 'align-top',
      render: (job) =>
        job.lastError ? (
          <span
            title={job.lastError}
            className="block max-w-[220px] truncate text-[12px] leading-[18px] text-danger"
          >
            {job.lastError}
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'nextExpectedAt',
      header: 'Next expected',
      cellClassName: 'align-top',
      render: (job) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(job.nextExpectedAt) || '—'}
        </span>
      ),
    },
    {
      key: 'lock',
      header: 'Lock',
      cellClassName: 'align-top',
      render: (job) =>
        job.lock ? (
          <span className="text-[13px] leading-[18px] text-ink-soft">
            {job.lock.active ? 'Active' : 'Expired'}
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'open',
      header: '',
      cellClassName: 'align-top',
      render: (job) => (
        <Link
          href={`/operations/jobs/${encodeURIComponent(job.name)}`}
          className="whitespace-nowrap text-[13px] font-medium text-ink underline underline-offset-4"
        >
          View
        </Link>
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Job health"
      description="See scheduled job heartbeats, stale or degraded states and active job locks."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={refresh}
        >
          Refresh
        </Button>
      }
    >
      <div className="space-y-6">
        <section className="admin-panel p-5 sm:p-6" aria-label="Job status filters">
          <FilterChips
            label="Filter jobs by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={statusOptions}
          />
          {checkedAt ? (
            <p className="mt-3 text-[13px] leading-[18px] text-ink-muted">
              Checked {formatRecoveryDateTime(checkedAt) || '—'}. Counts cover
              all scheduled jobs; the filter narrows the list below.
            </p>
          ) : null}
        </section>

        <section aria-label="Scheduled jobs">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">Scheduled jobs</h2>
            {status === 'ready' ? (
              <p className="text-[13px] text-ink-muted">
                <span className="tabular-nums">{jobs.length}</span>{' '}
                {jobs.length === 1 ? 'job' : 'jobs'}
                {statusFilter
                  ? ` with status ${jobStatusLabel(statusFilter).toLowerCase()}`
                  : ''}
              </p>
            ) : null}
          </div>

          <DataTable
            caption="Scheduled job health"
            columns={columns}
            rows={status === 'ready' ? jobs : []}
            rowKey={(job, index) => job?.name || `job-${index}`}
            loading={status === 'loading'}
            loadingLabel="Loading job health…"
            error={status === 'error' ? error : ''}
            errorTitle="We could not load job health."
            onRetry={refresh}
            empty={
              <EmptyState
                variant="inline"
                title={
                  statusFilter
                    ? 'No jobs have this status.'
                    : 'No scheduled jobs are registered.'
                }
                description={
                  statusFilter
                    ? 'Choose another status to see more jobs.'
                    : 'Job definitions will appear here once the API reports them.'
                }
              />
            }
            minWidthClass="min-w-[1080px]"
          />
        </section>

        <section aria-label="Job locks">
          <div className="mb-3">
            <h2 className="text-lg font-semibold">Job locks</h2>
            <p className="mt-1 text-[13px] text-ink-muted">
              Active locks show which worker currently owns a job; expired locks
              are reported inactive until MongoDB removes them.
            </p>
          </div>
          {status === 'loading' ? (
            <div className="admin-panel p-5" role="status" aria-live="polite">
              <Skeleton className="h-3 w-40" />
              <Skeleton className="mt-4 h-4 w-full" />
              <Skeleton className="mt-3 h-4 w-4/5" />
            </div>
          ) : (
            <JobLockTable locks={locks} />
          )}
        </section>
      </div>
    </AdminShell>
  );
}
