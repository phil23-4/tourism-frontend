import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../../components/AdminShell';
import RecordAuditTimeline from '../../../../components/audit/RecordAuditTimeline';
import DeletedResourceActions from '../../../../components/recovery/DeletedResourceActions';
import {
  Badge,
  ErrorState,
  Skeleton,
} from '../../../../components/ui';
import { adminRequest } from '../../../../lib/admin-client';
import { requireAdminPage } from '../../../../lib/admin-page';
import {
  deletedResourceSubtitle,
  deletedResourceSummary,
  deletedResourceTitle,
  formatRecoveryDateTime,
  resourceTypeLabel,
  shortId,
} from '../../../../lib/recovery';

function DetailItem({ label, children }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 break-words text-sm leading-[22px] text-ink">
        {children || '—'}
      </dd>
    </div>
  );
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  return {
    props: {
      ...guard.props,
      resourceType: String(context.params.resourceType),
      recordId: String(context.params.id),
    },
  };
}

export default function DeletedRecordDetailPage({
  admin,
  resourceType,
  recordId,
}) {
  const router = useRouter();
  const [resource, setResource] = useState(null);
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
          `/api/admin/restore-requests/deleted/${encodeURIComponent(
            resourceType
          )}/${encodeURIComponent(recordId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.resource) {
          throw new Error(
            'The API returned an unexpected deleted record response.'
          );
        }

        setResource(payload.resource);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load that deleted record. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [recordId, reloadKey, resourceType, router]);

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Deleted record"
        description="Inspect a retained deleted record before restoring or purging it."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading deleted record…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-8 w-80 max-w-full" />
            <Skeleton className="mt-6 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
        </div>
      </AdminShell>
    );
  }

  if (status === 'error' || !resource) {
    return (
      <AdminShell
        admin={admin}
        title="Deleted record"
        description="Inspect a retained deleted record before restoring or purging it."
      >
        <ErrorState
          title="We could not load that deleted record."
          description={
            error ||
            'The record may have been restored, purged or moved outside the retention window.'
          }
          onRetry={() => setReloadKey((key) => key + 1)}
        >
          <Link
            href={`/recovery/deleted?resourceType=${encodeURIComponent(
              resourceType
            )}`}
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to deleted records
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const title = deletedResourceTitle(resourceType, resource);
  const subtitle = deletedResourceSubtitle(resourceType, resource);
  const summary = deletedResourceSummary(resourceType, resource);
  const listHref = `/recovery/deleted?resourceType=${encodeURIComponent(
    resourceType
  )}`;
  const auditHref = {
    pathname: '/recovery/audit',
    query: { resourceType, resourceId: recordId },
  };
  const requestsHref = {
    pathname: '/recovery/restore-requests',
    query: { resourceType },
  };

  const handlePurged = (result) => {
    const query = result?.anonymized
      ? {
          resourceType,
          notice: 'anonymized',
        }
      : {
          resourceType,
          notice: 'purged',
          count: String(result?.purgedCount || 1),
        };

    router.push({ pathname: '/recovery/deleted', query });
  };

  return (
    <AdminShell
      admin={admin}
      title="Deleted record"
      description="Inspect a retained deleted record before restoring or purging it."
    >
      <Link
        href={listHref}
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to deleted records
      </Link>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6 xl:order-1">
          <section className="admin-panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="admin-eyebrow">
                  {resourceTypeLabel(resourceType)}
                </p>
                <h2 className="mt-2 break-words text-xl sm:text-2xl">
                  {title}
                </h2>
                {subtitle ? (
                  <p className="mt-1 break-words text-sm leading-[22px] text-ink-soft">
                    {subtitle}
                  </p>
                ) : null}
                <p
                  className="mt-2 break-all font-mono text-[12px] leading-[16px] text-ink-muted"
                  title={recordId}
                >
                  {recordId}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={resource.purgedAt ? 'neutral' : 'warning'}>
                  {resource.purgedAt ? 'Anonymized' : 'Deleted'}
                </Badge>
              </div>
            </div>
          </section>

          {summary.length > 0 ? (
            <section className="admin-panel p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Record summary</h2>
              <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {summary.map((item) => (
                  <DetailItem key={item.label} label={item.label}>
                    {item.value}
                  </DetailItem>
                ))}
              </dl>
            </section>
          ) : null}

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Deletion metadata</h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <DetailItem label="Deleted">
                {formatRecoveryDateTime(resource.deletedAt)}
              </DetailItem>
              <DetailItem label="Deletion reason">
                {resource.deletionReason}
              </DetailItem>
              <DetailItem label="Deleted by">
                {resource.deletedBy}
              </DetailItem>
              <DetailItem label="Deletion batch">
                {resource.deletionBatchId ? (
                  <Link
                    href={{
                      pathname: '/recovery/audit',
                      query: { batchId: resource.deletionBatchId },
                    }}
                    className="font-medium text-ink underline underline-offset-4"
                    title={resource.deletionBatchId}
                  >
                    {shortId(resource.deletionBatchId, 12)}
                  </Link>
                ) : (
                  '—'
                )}
              </DetailItem>
              <DetailItem label="Purged">
                {formatRecoveryDateTime(resource.purgedAt)}
              </DetailItem>
              <DetailItem label="Restored">
                {formatRecoveryDateTime(resource.restoredAt)}
              </DetailItem>
              <DetailItem label="Created">
                {formatRecoveryDateTime(resource.createdAt)}
              </DetailItem>
              <DetailItem label="Updated">
                {formatRecoveryDateTime(resource.updatedAt)}
              </DetailItem>
              <DetailItem label="Created by">
                {resource.createdBy}
              </DetailItem>
            </dl>
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <details>
              <summary className="cursor-pointer text-sm font-semibold text-ink">
                Show raw record data
              </summary>
              <pre className="mt-4 max-h-[420px] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-surface-muted p-4 text-xs leading-[18px] text-ink-soft">
                {JSON.stringify(resource, null, 2)}
              </pre>
            </details>
          </section>
        </div>

        <aside className="order-first space-y-4 xl:order-2">
          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Recovery actions</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Restores are whole-batch and require approval from a second
              administrator. Permanent purges are blocked until the retention
              window has elapsed and no restore request is pending.
            </p>
            <div className="mt-4">
              <DeletedResourceActions
                resourceType={resourceType}
                resourceId={recordId}
                resource={resource}
                onRequested={() => {
                  router.push({
                    pathname: '/recovery/restore-requests',
                    query: {
                      resourceType,
                      status: 'pending',
                      notice: 'requested',
                    },
                  });
                }}
                onPurged={handlePurged}
              />
            </div>
            <div className="mt-5 space-y-2 border-t border-line-soft pt-4">
              <Link
                href={auditHref}
                className="block text-sm font-medium text-ink underline underline-offset-4"
              >
                View this record in the audit log
              </Link>
              <Link
                href={requestsHref}
                className="block text-sm font-medium text-ink underline underline-offset-4"
              >
                Restore requests for this record type
              </Link>
            </div>
          </section>
        </aside>
      </div>

      <div className="mt-6">
        <RecordAuditTimeline
          resourceType={resourceType}
          resourceId={recordId}
        />
      </div>
    </AdminShell>
  );
}
