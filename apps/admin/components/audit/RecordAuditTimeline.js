import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ErrorState, Skeleton } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import { formatRecoveryDateTime } from '../../lib/recovery';
import { userDisplayName } from '../../lib/users';

function eventActor(event) {
  if (event.actor && typeof event.actor === 'object') {
    return {
      id: event.actor.id || event.actorId || '',
      label: userDisplayName(event.actor),
    };
  }

  return {
    id: '',
    label: event.actorRole || (event.actorId ? 'User' : 'System'),
  };
}

export default function RecordAuditTimeline({
  resourceType,
  resourceId,
  limit = 8,
  title = 'Audit trail',
  description = 'Recent administrator and system activity for this record.',
}) {
  const router = useRouter();
  const [events, setEvents] = useState([]);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!resourceType || !resourceId) return undefined;

    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        resourceType,
        resourceId,
        page: '1',
        limit: String(limit),
      });

      try {
        const payload = await adminRequest(
          `/api/admin/audit-events?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        setEvents(Array.isArray(payload?.events) ? payload.events : []);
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
            'We could not load this record’s audit trail. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [limit, reloadKey, resourceId, resourceType, router]);

  if (!resourceType || !resourceId) return null;

  return (
    <section className="admin-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            {description}
          </p>
        </div>
        <Link
          href={{
            pathname: '/recovery/audit',
            query: { resourceType, resourceId },
          }}
          className="text-sm font-medium text-ink underline underline-offset-4"
        >
          Open audit log
        </Link>
      </div>

      {status === 'loading' ? (
        <div role="status" aria-live="polite" className="mt-5">
          <p className="sr-only">Loading audit trail…</p>
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-3 h-4 w-2/3" />
        </div>
      ) : status === 'error' ? (
        <ErrorState
          className="mt-4"
          title="We could not load this record’s audit trail."
          description={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : events.length === 0 ? (
        <p className="mt-4 text-sm leading-[22px] text-ink-muted">
          No audit events have been recorded for this record yet.
        </p>
      ) : (
        <>
          <p className="mt-4 text-[13px] leading-[18px] text-ink-muted">
            Showing the latest {events.length}
            {totalResults > events.length
              ? ` of ${totalResults}`
              : ''}{' '}
            {totalResults === 1 ? 'event' : 'events'}.
          </p>
          <ol className="mt-4 space-y-4">
            {events.map((event) => {
              const actor = eventActor(event);
              const hasMetadata =
                event.metadata &&
                typeof event.metadata === 'object' &&
                Object.keys(event.metadata).length > 0;

              return (
                <li
                  key={event.id}
                  className="relative border-l border-line-soft pl-4"
                >
                  <span
                    className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full border border-paper bg-ink"
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <code className="break-words rounded-md bg-surface-muted px-1.5 py-0.5 text-[11px] leading-[16px] text-ink">
                      {event.action}
                    </code>
                    <span className="shrink-0 text-[12px] leading-[16px] text-ink-muted">
                      {formatRecoveryDateTime(event.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-[18px] text-ink-soft">
                    {actor.id ? (
                      <Link
                        href={`/people/${encodeURIComponent(actor.id)}`}
                        className="font-medium text-ink underline underline-offset-4"
                      >
                        {actor.label}
                      </Link>
                    ) : (
                      actor.label
                    )}
                    {event.reason ? ` · ${event.reason}` : ''}
                  </p>
                  {hasMetadata ? (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-[13px] font-medium text-ink">
                        Metadata
                      </summary>
                      <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-surface-muted p-3 text-xs leading-[18px] text-ink-soft">
                        {JSON.stringify(event.metadata, null, 2)}
                      </pre>
                    </details>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}
