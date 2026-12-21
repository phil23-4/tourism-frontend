import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { EmptyState, ErrorState, InlineMessage, Skeleton } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import { formatRecoveryDateTime } from '../../lib/recovery';
import { overviewStatusLabel } from '../../lib/overview';

function count(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function StatusCounts({ counts, statusHref }) {
  const entries = Object.entries(counts || {});

  if (entries.length === 0) return null;

  return (
    <dl className="mt-3 space-y-2">
      {entries.map(([status, value]) => (
        <div key={status} className="flex items-center justify-between gap-3 text-sm">
          <dt className="text-ink-soft">
            {statusHref ? (
              <Link
                href={statusHref(status)}
                className="underline-offset-4 hover:underline"
              >
                {overviewStatusLabel(status)}
              </Link>
            ) : (
              overviewStatusLabel(status)
            )}
          </dt>
          <dd className="tabular-nums font-medium text-ink">
            {count(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function FacetValue({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="tabular-nums font-medium text-ink">{count(value)}</dd>
    </div>
  );
}

const FACET_KEYS = ['approvals', 'support', 'webhooks', 'exports', 'jobs'];

// Permission-filtered operational counters from GET /v1/admin/overview. The API
// only returns facets the caller may read; a caller with none gets a 403
// PERMISSION_DENIED instead of an object full of zeros. Both cases are shown
// explicitly here rather than being flattened into the same empty state.
export default function OperationalOverview({ reloadKey = 0 }) {
  const router = useRouter();
  const [status, setStatus] = useState('loading');
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest('/api/admin/overview', {
          signal: controller.signal,
        });

        if (!active) return;

        if (!payload?.counters || typeof payload.counters !== 'object') {
          throw new Error(
            'The API returned an unexpected operational overview response.'
          );
        }

        setOverview({
          generatedAt: payload.generatedAt || null,
          counters: payload.counters,
        });
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        if (
          requestError?.status === 403 ||
          requestError?.errorCode === 'PERMISSION_DENIED'
        ) {
          setStatus('denied');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load the operational counters. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, retryKey, router]);

  const counters = overview?.counters || {};
  const presentFacets = FACET_KEYS.filter((key) =>
    Object.prototype.hasOwnProperty.call(counters, key)
  );

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-label="Operational overview"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Operational overview</h2>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            Permission-filtered counters for approvals, support, webhooks,
            exports and jobs.
          </p>
        </div>
        <Link
          href="/reports"
          className="text-sm font-medium text-ink underline underline-offset-4"
        >
          Open reports
        </Link>
      </div>

      {status === 'loading' ? (
        <div role="status" aria-live="polite" className="mt-5">
          <p className="sr-only">Loading operational counters…</p>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index}>
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-3 h-3 w-full" />
                <Skeleton className="mt-2 h-3 w-4/5" />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {status === 'denied' ? (
        <InlineMessage tone="info" className="mt-4">
          Your role does not have permission to view any operational counters.
          Ask an administrator for the relevant read permission.
        </InlineMessage>
      ) : null}

      {status === 'error' ? (
        <ErrorState
          className="mt-4"
          title="We could not load the operational counters."
          description={error}
          onRetry={() => setRetryKey((key) => key + 1)}
        />
      ) : null}

      {status === 'ready' && presentFacets.length === 0 ? (
        <EmptyState
          variant="inline"
          className="mt-4"
          title="No operational counters are available."
          description="The API returned no facets for your role."
        />
      ) : null}

      {status === 'ready' && presentFacets.length > 0 ? (
        <>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Object.prototype.hasOwnProperty.call(counters, 'approvals') ? (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">Approvals</h3>
                  <Link
                    href="/operations/approvals"
                    className="text-[13px] font-medium text-ink underline underline-offset-4"
                  >
                    Open approvals
                  </Link>
                </div>
                <dl className="mt-3 space-y-2">
                  <FacetValue
                    label="Pending"
                    value={counters.approvals?.pending}
                  />
                  <FacetValue
                    label="Expiring soon"
                    value={counters.approvals?.expiringSoon}
                  />
                </dl>
              </div>
            ) : null}

            {Object.prototype.hasOwnProperty.call(counters, 'support') ? (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">Support</h3>
                  <Link
                    href="/support"
                    className="text-[13px] font-medium text-ink underline underline-offset-4"
                  >
                    Open support
                  </Link>
                </div>
                <dl className="mt-3 space-y-2">
                  <FacetValue
                    label="Unassigned open tickets"
                    value={counters.support?.unassigned}
                  />
                </dl>
                <StatusCounts
                  counts={counters.support?.byStatus}
                  statusHref={(value) =>
                    `/support?status=${encodeURIComponent(value)}`
                  }
                />
              </div>
            ) : null}

            {Object.prototype.hasOwnProperty.call(counters, 'webhooks') ? (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">Webhooks</h3>
                  <Link
                    href="/operations/webhooks"
                    className="text-[13px] font-medium text-ink underline underline-offset-4"
                  >
                    Open webhooks
                  </Link>
                </div>
                <StatusCounts
                  counts={counters.webhooks?.byStatus}
                  statusHref={(value) =>
                    `/operations/webhooks?status=${encodeURIComponent(value)}`
                  }
                />
              </div>
            ) : null}

            {Object.prototype.hasOwnProperty.call(counters, 'exports') ? (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">Exports</h3>
                  <Link
                    href="/operations/exports"
                    className="text-[13px] font-medium text-ink underline underline-offset-4"
                  >
                    Open exports
                  </Link>
                </div>
                <StatusCounts
                  counts={counters.exports?.byStatus}
                  statusHref={(value) =>
                    `/operations/exports?status=${encodeURIComponent(value)}`
                  }
                />
              </div>
            ) : null}

            {Object.prototype.hasOwnProperty.call(counters, 'jobs') ? (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">Jobs</h3>
                  <Link
                    href="/operations/jobs"
                    className="text-[13px] font-medium text-ink underline underline-offset-4"
                  >
                    Open job health
                  </Link>
                </div>
                <dl className="mt-3 space-y-2">
                  <FacetValue
                    label="Active locks"
                    value={counters.jobs?.activeLocks}
                  />
                </dl>
                <StatusCounts
                  counts={counters.jobs?.byStatus}
                  statusHref={(value) =>
                    `/operations/jobs?status=${encodeURIComponent(value)}`
                  }
                />
              </div>
            ) : null}
          </div>

          {overview?.generatedAt ? (
            <p className="mt-5 text-[12px] leading-[18px] text-ink-muted">
              Snapshot generated{' '}
              {formatRecoveryDateTime(overview.generatedAt) || '—'}. Only
              facets your role can read are shown.
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
