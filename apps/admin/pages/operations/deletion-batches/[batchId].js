import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import {
  DeletionBatchStatusBadge,
  DeletionResourceStateBadge,
} from '../../../components/operations/DeletionBatchBadges';
import { RestoreRequestStatusBadge } from '../../../components/recovery/RecoveryBadges';
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  ErrorState,
  FormField,
  InlineMessage,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  isDeletionBatchId,
  validateDeletionBatchActionInput,
} from '../../../lib/deletion-batches';
import {
  deletedResourceSubtitle,
  deletedResourceTitle,
  formatRecoveryDateTime,
  isObjectId,
  resourceTypeLabel,
  shortId,
} from '../../../lib/recovery';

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

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-2 text-xl font-semibold tabular-nums text-ink">
        {Number.isFinite(Number(value)) ? Number(value) : 0}
      </dd>
    </div>
  );
}

function actorLabel(event) {
  if (event?.actorRole) return event.actorRole;
  if (event?.actorId) return `Administrator ${shortId(event.actorId, 8)}`;
  return 'System';
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  const batchId = String(context.params?.batchId || '');

  if (!isDeletionBatchId(batchId)) return { notFound: true };

  return {
    props: {
      ...guard.props,
      batchId,
    },
  };
}

export default function DeletionBatchDetailPage({ admin, batchId }) {
  const router = useRouter();
  const [detail, setDetail] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [actionResult, setActionResult] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [reason, setReason] = useState('');
  const [reasonErrors, setReasonErrors] = useState({});
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);

  const canManage = hasPermission(admin, 'deletionBatches.manage');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/deletion-batches/${encodeURIComponent(batchId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.batch) {
          throw new Error(
            'The API returned an unexpected deletion-batch response.'
          );
        }

        setDetail(payload);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.status === 404
            ? 'That deletion batch was not found. It may have been removed.'
            : requestError?.message ||
                'We could not load that deletion batch. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [batchId, reloadKey, router]);

  const refreshDetail = useCallback(
    () => setReloadKey((key) => key + 1),
    []
  );

  const openAction = (action) => {
    setPendingAction(action);
    setReason('');
    setReasonErrors({});
    setActionError('');
  };

  const closeAction = () => {
    if (saving) return;
    setPendingAction(null);
    setReason('');
    setReasonErrors({});
    setActionError('');
  };

  const submitAction = async () => {
    if (!pendingAction || saving) return;

    const validation = validateDeletionBatchActionInput({ reason });

    if (!validation.valid) {
      setReasonErrors(validation.errors);
      return;
    }

    setReasonErrors({});
    setActionError('');
    setSaving(true);

    try {
      const payload = await adminRequest(
        `/api/admin/deletion-batches/${encodeURIComponent(batchId)}/${pendingAction}`,
        {
          method: 'POST',
          body: validation.value,
        }
      );

      setSaving(false);
      setPendingAction(null);
      setReason('');
      setActionResult({
        action: pendingAction,
        operation: payload?.operation || null,
      });
      setNotice(
        pendingAction === 'restore'
          ? 'A restore request has been submitted for four-eyes approval.'
          : 'A purge request has been submitted for four-eyes approval.'
      );
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setSaving(false);

      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setActionError(
        requestError?.message ||
          'We could not submit that request. Please try again.'
      );
    }
  };

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Deletion batch"
        description="Inspect the root resource, cascaded deletion state, restore requests and audit events."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading deletion batch…</p>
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
        title="Deletion batch"
        description="Inspect the root resource, cascaded deletion state, restore requests and audit events."
      >
        <ErrorState
          title="We could not load that deletion batch."
          description={
            error || 'The deletion batch may have been removed. Try again.'
          }
          onRetry={refreshDetail}
        >
          <Link
            href="/operations/deletion-batches"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to deletion batches
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const batch = detail.batch;
  const root = detail.rootResource;
  const resources = Array.isArray(detail.resources) ? detail.resources : [];
  const summary = detail.summary || { total: 0, byType: {}, byState: {} };
  const byState = summary.byState || {};
  const byTypeEntries = Object.entries(summary.byType || {}).filter(
    ([, count]) => Number(count) > 0
  );
  const rootType = root?.resourceType || batch.rootResourceType;
  const rootId = root?.id || batch.rootResourceId;
  const auditEvents = Array.isArray(detail.auditEvents)
    ? [...detail.auditEvents].reverse()
    : [];
  const shownEvents = auditEvents.slice(0, 100);
  const restoreRequests = Array.isArray(detail.restoreRequests)
    ? detail.restoreRequests
    : [];
  const hasRestorable =
    Number(byState.deleted || 0) > 0 && Number(byState.purged || 0) === 0;
  const canPurge = root?.state === 'deleted';

  const resourceColumns = [
    {
      key: 'resource',
      header: 'Resource',
      cellClassName: 'align-top',
      render: (resource) => {
        const title = deletedResourceTitle(resource.resourceType, resource);
        const subtitle = deletedResourceSubtitle(
          resource.resourceType,
          resource
        );
        const href = `/recovery/deleted/${encodeURIComponent(
          resource.resourceType
        )}/${encodeURIComponent(resource.id)}`;

        return (
          <div className="min-w-[180px] max-w-[300px]">
            {resource.state === 'purged' ? (
              <span className="text-[13px] font-medium leading-[18px] text-ink">
                {title}
              </span>
            ) : (
              <Link
                href={href}
                className="text-[13px] font-medium leading-[18px] text-ink underline underline-offset-4"
              >
                {title}
              </Link>
            )}
            <span className="mt-0.5 block break-all font-mono text-[11px] leading-[16px] text-ink-muted">
              {resource.id}
            </span>
            {subtitle ? (
              <span className="mt-0.5 block text-[12px] leading-[17px] text-ink-muted">
                {subtitle}
              </span>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'type',
      header: 'Type',
      cellClassName: 'align-top',
      render: (resource) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-soft">
          {resourceTypeLabel(resource.resourceType)}
        </span>
      ),
    },
    {
      key: 'state',
      header: 'State',
      cellClassName: 'align-top',
      render: (resource) => (
        <DeletionResourceStateBadge state={resource.state} />
      ),
    },
    {
      key: 'deletedAt',
      header: 'Deleted',
      cellClassName: 'align-top',
      render: (resource) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(resource.deletedAt) || '—'}
        </span>
      ),
    },
    {
      key: 'restoredAt',
      header: 'Restored',
      cellClassName: 'align-top',
      render: (resource) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(resource.restoredAt) || '—'}
        </span>
      ),
    },
    {
      key: 'purgedAt',
      header: 'Purged',
      cellClassName: 'align-top',
      render: (resource) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(resource.purgedAt) || '—'}
        </span>
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Deletion batch"
      description="Inspect the root resource, cascaded deletion state, restore requests and audit events."
    >
      <Link
        href="/operations/deletion-batches"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to deletion batches
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}{' '}
          {actionResult?.operation?.approval ? (
            <Link
              href={`/operations/approvals/${encodeURIComponent(
                actionResult.operation.approval
              )}`}
              className="font-medium underline underline-offset-4"
            >
              View approval request
            </Link>
          ) : null}
        </InlineMessage>
      ) : null}

      <div className="mt-6 space-y-6">
        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="deletion-batch-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0">
              <p className="admin-eyebrow">Deletion batch</p>
              <h2
                id="deletion-batch-heading"
                className="mt-2 break-words text-xl font-semibold text-ink sm:text-2xl"
              >
                {shortId(batch.batchId, 12) || batch.batchId}
              </h2>
              <p className="mt-1 break-all font-mono text-[12px] leading-[18px] text-ink-muted">
                {batch.batchId}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <DeletionBatchStatusBadge status={batch.status} />
                <Badge tone="neutral">
                  {resourceTypeLabel(batch.rootResourceType)}
                </Badge>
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
              {canManage ? (
                <>
                  <Button
                    size="sm"
                    disabled={!hasRestorable}
                    onClick={() => openAction('restore')}
                  >
                    Restore batch
                  </Button>
                  <Button
                    size="sm"
                    variant="danger-subtle"
                    disabled={!canPurge}
                    onClick={() => openAction('purge')}
                  >
                    Purge batch
                  </Button>
                </>
              ) : null}
            </div>
          </div>

          {!canManage ? (
            <InlineMessage tone="info" className="mt-5">
              Your role can view this batch but not request changes. The{' '}
              <code className="font-mono text-[12px]">
                deletionBatches.manage
              </code>{' '}
              permission is required.
            </InlineMessage>
          ) : (
            <InlineMessage tone="info" className="mt-5">
              Restore and purge requests enter the four-eyes approval queue.
              Nothing changes until a different administrator approves the
              request.
            </InlineMessage>
          )}

          <dl className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <DetailItem label="Root resource">
              {root ? (
                <Link
                  href={`/recovery/deleted/${encodeURIComponent(
                    rootType
                  )}/${encodeURIComponent(rootId)}`}
                  className="font-medium text-ink underline underline-offset-4"
                >
                  {deletedResourceTitle(rootType, root)}
                </Link>
              ) : (
                `Unavailable ${resourceTypeLabel(rootType)}`
              )}
            </DetailItem>
            <DetailItem label="Root ID">
              <span className="break-all font-mono text-[12px]">
                {rootId || '—'}
              </span>
            </DetailItem>
            <DetailItem label="Requested by">
              {batch.actorId ? (
                <Link
                  href={`/people/${encodeURIComponent(batch.actorId)}`}
                  className="font-medium text-ink underline underline-offset-4"
                >
                  {shortId(batch.actorId, 8)}
                </Link>
              ) : (
                'System'
              )}
            </DetailItem>
            <DetailItem label="Created">
              {formatRecoveryDateTime(batch.createdAt) || '—'}
            </DetailItem>
            <DetailItem label="Completed">
              {formatRecoveryDateTime(batch.completedAt) || '—'}
            </DetailItem>
            <DetailItem label="Reason">{batch.reason || '—'}</DetailItem>
            <DetailItem label="Error">{batch.error || '—'}</DetailItem>
            <DetailItem label="Actor role">
              {batch.actorRole || '—'}
            </DetailItem>
          </dl>
        </section>

        <section className="admin-panel p-5 sm:p-6" aria-labelledby="deletion-summary-heading">
          <h2
            id="deletion-summary-heading"
            className="text-lg font-semibold text-ink"
          >
            Cascaded resources
          </h2>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            Counts come from the batch detail and include resources linked to
            this deletion.
          </p>

          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Stat label="Total" value={summary.total} />
            <Stat label="Deleted" value={byState.deleted} />
            <Stat label="Restored" value={byState.restored} />
            <Stat label="Purged" value={byState.purged} />
            <Stat label="Linked" value={byState.linked} />
          </dl>

          {byTypeEntries.length ? (
            <p className="mt-4 text-[13px] leading-[18px] text-ink-soft">
              <span className="font-medium text-ink">By type:</span>{' '}
              {byTypeEntries
                .map(
                  ([type, count]) =>
                    `${resourceTypeLabel(type)}: ${Number(count)}`
                )
                .join(' · ')}
            </p>
          ) : null}

          <div className="mt-5">
            {!hasRestorable && canManage ? (
              <p className="mb-3 text-[13px] leading-[18px] text-ink-muted">
                Restore is unavailable because there are no deleted resources,
                or the batch contains purged resources.
              </p>
            ) : null}
            {canManage && !canPurge ? (
              <p className="mb-3 text-[13px] leading-[18px] text-ink-muted">
                Purge is available only while the root resource is still
                deleted.
              </p>
            ) : null}

            <DataTable
              caption="Cascaded deletion batch resources"
              columns={resourceColumns}
              rows={resources}
              rowKey={(resource, index) =>
                resource.id || `${resource.resourceType}-${index}`
              }
              empty={
                <p className="text-sm leading-[22px] text-ink-muted">
                  No cascaded resources are recorded for this batch.
                </p>
              }
              minWidthClass="min-w-[780px]"
            />
          </div>
        </section>

        {restoreRequests.length ? (
          <section className="admin-panel p-5 sm:p-6" aria-labelledby="deletion-requests-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2
                  id="deletion-requests-heading"
                  className="text-lg font-semibold text-ink"
                >
                  Restore requests
                </h2>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  Earlier per-record restore requests linked to this batch.
                </p>
              </div>
              <Link
                href="/recovery/restore-requests"
                className="text-sm font-medium text-ink underline underline-offset-4"
              >
                Open restore requests
              </Link>
            </div>

            <ul className="mt-4 space-y-3">
              {restoreRequests.map((request, index) => (
                <li
                  key={request.id || `restore-request-${index}`}
                  className="flex flex-wrap items-start justify-between gap-2 border-b border-line-soft pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="break-all font-mono text-[11px] leading-[16px] text-ink-muted">
                      {request.id || '—'}
                    </p>
                    <p className="mt-1 text-[13px] leading-[18px] text-ink-soft">
                      {request.reason || 'No reason recorded'}
                    </p>
                    {request.decisionReason ? (
                      <p className="mt-1 text-[12px] leading-[17px] text-ink-muted">
                        Decision: {request.decisionReason}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <RestoreRequestStatusBadge status={request.status} />
                    <span className="text-[12px] leading-[18px] text-ink-muted">
                      {formatRecoveryDateTime(request.createdAt) || '—'}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="admin-panel p-5 sm:p-6" aria-labelledby="deletion-audit-heading">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2
                id="deletion-audit-heading"
                className="text-lg font-semibold text-ink"
              >
                Audit trail
              </h2>
              <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                {detail.auditEventCount || shownEvents.length
                  ? `Showing the latest ${shownEvents.length} of ${
                      detail.auditEventCount || auditEvents.length
                    } events.`
                  : 'No audit events have been recorded for this batch yet.'}
              </p>
            </div>
            <Link
              href={{
                pathname: '/recovery/audit',
                query: { batchId: batch.batchId },
              }}
              className="text-sm font-medium text-ink underline underline-offset-4"
            >
              Open audit log
            </Link>
          </div>

          {shownEvents.length ? (
            <ol className="mt-4 space-y-4">
              {shownEvents.map((event, index) => (
                <li
                  key={event.id || `audit-${index}`}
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
                      {formatRecoveryDateTime(event.createdAt) || '—'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-[18px] text-ink-soft">
                    {event.actorId && isObjectId(event.actorId) ? (
                      <Link
                        href={`/people/${encodeURIComponent(event.actorId)}`}
                        className="font-medium text-ink underline underline-offset-4"
                      >
                        {actorLabel(event)}
                      </Link>
                    ) : (
                      actorLabel(event)
                    )}
                    {event.reason ? ` · ${event.reason}` : ''}
                  </p>
                  {event.metadata &&
                  typeof event.metadata === 'object' &&
                  Object.keys(event.metadata).length ? (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-[13px] font-medium text-ink">
                        Metadata
                      </summary>
                      <pre className="mt-2 max-h-[300px] overflow-auto rounded-xl bg-surface-muted p-3 text-[12px] leading-[18px] text-ink-soft">
                        {JSON.stringify(event.metadata, null, 2)}
                      </pre>
                    </details>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : null}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={closeAction}
        title={
          pendingAction === 'restore'
            ? 'Request restore?'
            : 'Request purge?'
        }
        description={
          pendingAction === 'restore'
            ? 'This creates a restore request through the four-eyes approval workflow. Nothing is restored until a different administrator approves it.'
            : 'This creates a purge request through the four-eyes approval workflow. If approved, the batch resources are permanently deleted and cannot be recovered.'
        }
        confirmLabel={
          pendingAction === 'restore' ? 'Request restore' : 'Request purge'
        }
        pendingLabel={
          pendingAction === 'restore'
            ? 'Requesting restore…'
            : 'Requesting purge…'
        }
        tone={pendingAction === 'purge' ? 'danger' : 'default'}
        pending={saving}
        error={actionError}
        onConfirm={submitAction}
      >
        {pendingAction === 'purge' ? (
          <InlineMessage tone="warning">
            Purge is irreversible once approved. The API also re-checks the
            retention window and any pending restore requests.
          </InlineMessage>
        ) : null}

        <div className="mt-4 rounded-2xl border border-line-soft bg-surface-raised p-4">
          <p className="text-sm font-medium text-ink">
            {root ? deletedResourceTitle(rootType, root) : batch.batchId}
          </p>
          <p className="mt-1 break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {batch.batchId}
          </p>
        </div>

        <div className="mt-4">
          <FormField
            id="deletion-batch-action-reason"
            label="Reason"
            optional
            error={reasonErrors.reason}
            hint="Add context for the approver and the audit trail (up to 1000 characters)."
          >
            {({ id, describedBy, invalid }) => (
              <textarea
                id={id}
                rows={3}
                maxLength={1000}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  setReasonErrors({});
                  setActionError('');
                }}
                className="admin-field h-auto min-h-[112px] resize-y py-3"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        </div>
      </ConfirmDialog>
    </AdminShell>
  );
}
