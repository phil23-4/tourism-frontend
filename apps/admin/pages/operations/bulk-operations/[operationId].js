import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import RecordAuditTimeline from '../../../components/audit/RecordAuditTimeline';
import { ApprovalStatusBadge } from '../../../components/operations/ApprovalBadges';
import {
  BulkOperationItemStatusBadge,
  BulkOperationStatusBadge,
} from '../../../components/operations/BulkOperationBadges';
import {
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
  BULK_OPERATION_CANCELLABLE_STATUSES,
  BULK_OPERATION_RETRYABLE_STATUSES,
  bulkOperationActionLabel,
  validateBulkOperationActionInput,
} from '../../../lib/bulk-operations';
import {
  formatRecoveryDateTime,
  isObjectId,
  resourceTypeLabel,
  shortId,
} from '../../../lib/recovery';
import { userDisplayName } from '../../../lib/users';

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

function ActorLink({ value }) {
  if (!value) return '—';

  const id = typeof value === 'object' ? String(value.id || value._id || '') : String(value);
  const label =
    typeof value === 'object' ? userDisplayName(value) : `Administrator ${shortId(value, 8)}`;

  if (!isObjectId(id)) return label;

  return (
    <Link
      href={`/people/${encodeURIComponent(id)}`}
      className="font-medium text-ink underline underline-offset-4"
    >
      {label}
    </Link>
  );
}

function previewValue(value, max = 140) {
  if (value === undefined || value === null) return '';
  let text;
  try {
    text = typeof value === 'string' ? value : JSON.stringify(value);
  } catch (error) {
    text = String(value);
  }
  if (!text || text === '{}' || text === '[]') return '';
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  const operationId = String(context.params?.operationId || '');

  if (!isObjectId(operationId)) return { notFound: true };

  return {
    props: {
      ...guard.props,
      operationId,
    },
  };
}

export default function BulkOperationDetailPage({ admin, operationId }) {
  const router = useRouter();
  const created = router.query.created === '1';
  const canCreate = hasPermission(admin, 'operations.create');
  const canCancel = hasPermission(admin, 'operations.cancel');
  const [detail, setDetail] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [reason, setReason] = useState('');
  const [reasonErrors, setReasonErrors] = useState({});
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/bulk-operations/${encodeURIComponent(operationId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.operation?.id) {
          throw new Error(
            'The API returned an unexpected bulk operation response.'
          );
        }

        setDetail({
          operation: payload.operation,
          items: Array.isArray(payload.items) ? payload.items : [],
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
            ? 'That bulk operation was not found. It may have been removed.'
            : requestError?.message ||
                'We could not load that bulk operation. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [operationId, reloadKey, router]);

  const refreshDetail = useCallback(
    () => setReloadKey((key) => key + 1),
    []
  );

  const openAction = (nextAction) => {
    setPendingAction(nextAction);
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

    const validation = validateBulkOperationActionInput({ reason });

    if (!validation.valid) {
      setReasonErrors(validation.errors);
      return;
    }

    setReasonErrors({});
    setActionError('');
    setSaving(true);

    try {
      const payload = await adminRequest(
        `/api/admin/bulk-operations/${encodeURIComponent(operationId)}/${pendingAction}`,
        {
          method: 'POST',
          body: validation.value,
        }
      );

      setSaving(false);
      setPendingAction(null);
      setReason('');

      if (pendingAction === 'retry') {
        const count = Math.max(0, Number(payload?.retriedItems) || 0);
        setNotice(
          count
            ? `${count} failed ${count === 1 ? 'item has' : 'items have'} been queued for retry.`
            : 'The failed items have been queued for retry.'
        );
      } else if (payload?.operation?.status === 'cancelled') {
        setNotice('The operation has been cancelled.');
      } else {
        setNotice(
          'Cancellation requested. A running operation stops after its current item; pending items will be skipped.'
        );
      }

      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setSaving(false);

      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setActionError(
        requestError?.message ||
          'We could not complete that action. Please try again.'
      );
    }
  };

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Bulk operation"
        description="Inspect per-item progress, results and available actions for this bulk operation."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading bulk operation…</p>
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
        title="Bulk operation"
        description="Inspect per-item progress, results and available actions for this bulk operation."
      >
        <ErrorState
          title="We could not load that bulk operation."
          description={
            error || 'The bulk operation may have been removed. Try again.'
          }
          onRetry={refreshDetail}
        >
          <Link
            href="/operations/bulk-operations"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to bulk operations
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const operation = detail.operation;
  const items = detail.items;
  const totalItems = Math.max(0, Number(operation.totalItems) || 0);
  const processedItems = Math.max(0, Number(operation.processedItems) || 0);
  const succeededItems = Math.max(0, Number(operation.succeededItems) || 0);
  const failedItems = Math.max(0, Number(operation.failedItems) || 0);
  const skippedItems = Math.max(0, Number(operation.skippedItems) || 0);
  const progress = totalItems
    ? Math.min(100, Math.round((processedItems / totalItems) * 100))
    : 0;
  const approval =
    operation.approval && typeof operation.approval === 'object'
      ? operation.approval
      : null;
  const approvalId =
    approval?.id || (typeof operation.approval === 'string' ? operation.approval : '');
  const failedItemCount = items.filter((item) => item.status === 'failed').length;
  const canRetry =
    canCreate &&
    BULK_OPERATION_RETRYABLE_STATUSES.includes(operation.status) &&
    (failedItems > 0 || failedItemCount > 0);
  const canRequestCancel =
    canCancel &&
    BULK_OPERATION_CANCELLABLE_STATUSES.includes(operation.status);
  const shownItems = items.slice(0, 200);

  const itemColumns = [
    {
      key: 'resource',
      header: 'Resource',
      cellClassName: 'align-top',
      render: (item) => {
        const input = previewValue(item.input);
        return (
          <div className="min-w-[180px] max-w-[300px]">
            <span className="block text-[13px] leading-[18px] text-ink-soft">
              {resourceTypeLabel(item.resourceType)}
            </span>
            <span className="mt-0.5 block break-all font-mono text-[11px] leading-[16px] text-ink">
              {item.resourceId || '—'}
            </span>
            {input ? (
              <span className="mt-0.5 block break-all text-[12px] leading-[17px] text-ink-muted">
                Input: {input}
              </span>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (item) => (
        <BulkOperationItemStatusBadge status={item.status} />
      ),
    },
    {
      key: 'attempts',
      header: 'Attempts',
      align: 'right',
      cellClassName: 'align-top',
      render: (item) => (
        <span className="tabular-nums text-[13px]">
          {Number(item.attempts) || 0}
        </span>
      ),
    },
    {
      key: 'error',
      header: 'Error',
      cellClassName: 'align-top',
      render: (item) =>
        item.error ? (
          <span
            title={item.error}
            className="block max-w-[240px] break-words text-[12px] leading-[18px] text-danger"
          >
            {item.error}
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'result',
      header: 'Result',
      cellClassName: 'align-top',
      render: (item) => {
        const result = previewValue(item.result);
        return result ? (
          <span
            title={JSON.stringify(item.result)}
            className="block max-w-[240px] break-words font-mono text-[11px] leading-[16px] text-ink-soft"
          >
            {result}
          </span>
        ) : (
          '—'
        );
      },
    },
    {
      key: 'startedAt',
      header: 'Started',
      cellClassName: 'align-top',
      render: (item) => (
        <span className="whitespace-nowrap text-[12px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(item.startedAt) || '—'}
        </span>
      ),
    },
    {
      key: 'finishedAt',
      header: 'Finished',
      cellClassName: 'align-top',
      render: (item) => (
        <span className="whitespace-nowrap text-[12px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(item.finishedAt) || '—'}
        </span>
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Bulk operation"
      description="Inspect per-item progress, results and available actions for this bulk operation."
    >
      <Link
        href="/operations/bulk-operations"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to bulk operations
      </Link>

      {created && !notice ? (
        <InlineMessage tone="success" className="mt-4">
          Bulk operation submitted. Its status and item progress will appear
          below.
        </InlineMessage>
      ) : null}

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="mt-6 space-y-6">
        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="bulk-operation-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0">
              <p className="admin-eyebrow">Bulk operation</p>
              <h2
                id="bulk-operation-heading"
                className="mt-2 break-words text-xl font-semibold text-ink sm:text-2xl"
              >
                {bulkOperationActionLabel(operation.action)}
              </h2>
              <p className="mt-1 break-all font-mono text-[12px] leading-[18px] text-ink-muted">
                {operation.id}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <BulkOperationStatusBadge status={operation.status} />
                <span className="text-[13px] text-ink-muted">
                  {resourceTypeLabel(operation.resourceType)}
                </span>
                {operation.requiresApproval ? (
                  <span className="text-[13px] text-ink-muted">
                    · approval required
                  </span>
                ) : null}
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
              {canRequestCancel ? (
                <Button
                  variant="danger-subtle"
                  size="sm"
                  onClick={() => openAction('cancel')}
                >
                  Cancel operation
                </Button>
              ) : null}
              {canRetry ? (
                <Button size="sm" onClick={() => openAction('retry')}>
                  Retry failed items
                </Button>
              ) : null}
            </div>
          </div>

          {operation.status === 'awaiting_approval' ? (
            <InlineMessage tone="info" className="mt-5">
              This operation is waiting for four-eyes approval. A different
              administrator must approve the request before it can be queued.
              {approvalId ? (
                <>
                  {' '}
                  <Link
                    href={`/operations/approvals/${encodeURIComponent(
                      approvalId
                    )}`}
                    className="font-medium underline underline-offset-4"
                  >
                    View approval request
                  </Link>
                </>
              ) : null}
            </InlineMessage>
          ) : null}

          {operation.status === 'running' &&
          operation.cancelRequestedAt ? (
            <InlineMessage tone="warning" className="mt-5">
              Cancellation has been requested. The operation will stop after
              its current item and skip the remaining pending items.
            </InlineMessage>
          ) : null}

          {operation.status === 'rejected' ? (
            <InlineMessage tone="info" className="mt-5">
              The approval request for this operation was rejected, so its
              pending items were skipped.
            </InlineMessage>
          ) : null}

          {operation.status === 'expired' ? (
            <InlineMessage tone="info" className="mt-5">
              The approval request expired before a decision was recorded, so
              its pending items were skipped.
            </InlineMessage>
          ) : null}

          {operation.lastError ? (
            <InlineMessage tone="error" className="mt-5">
              {operation.lastError}
            </InlineMessage>
          ) : null}

          {!canCreate && !canCancel ? (
            <InlineMessage tone="info" className="mt-5">
              Your role can view this operation but not cancel it or retry its
              failed items.
            </InlineMessage>
          ) : null}

          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">Progress</h3>
              <span className="text-[13px] text-ink-muted tabular-nums">
                {processedItems} / {totalItems} processed ({progress}%)
              </span>
            </div>
            <div
              className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted"
              role="progressbar"
              aria-label="Bulk operation progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div
                className="h-full rounded-full bg-ink"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ['Total', totalItems],
              ['Succeeded', succeededItems],
              ['Failed', failedItems],
              ['Skipped', skippedItems],
              ['Processed', processedItems],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-2xl border border-line-soft bg-surface-raised p-4"
              >
                <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                  {label}
                </dt>
                <dd className="mt-2 text-xl font-semibold tabular-nums text-ink">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          <dl className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <DetailItem label="Action key">
              <span className="break-all font-mono text-[12px]">
                {operation.action || '—'}
              </span>
            </DetailItem>
            <DetailItem label="Requested by">
              <ActorLink value={operation.requestedBy} />
            </DetailItem>
            <DetailItem label="Approved by">
              <ActorLink value={operation.approvedBy} />
            </DetailItem>
            <DetailItem label="Approval">
              {approval ? (
                <Link
                  href={`/operations/approvals/${encodeURIComponent(
                    approval.id || ''
                  )}`}
                  className="inline-flex"
                >
                  <ApprovalStatusBadge status={approval.status || 'pending'} />
                </Link>
              ) : approvalId ? (
                <Link
                  href={`/operations/approvals/${encodeURIComponent(
                    approvalId
                  )}`}
                  className="font-medium text-ink underline underline-offset-4"
                >
                  View approval
                </Link>
              ) : (
                'Not required'
              )}
            </DetailItem>
            <DetailItem label="Requires approval">
              {operation.requiresApproval ? 'Yes' : 'No'}
            </DetailItem>
            <DetailItem label="Requested reason">
              {operation.reason || '—'}
            </DetailItem>
            <DetailItem label="Request ID">
              <span className="break-all font-mono text-[12px]">
                {operation.requestId || '—'}
              </span>
            </DetailItem>
            <DetailItem label="Approved at">
              {formatRecoveryDateTime(operation.approvedAt) || '—'}
            </DetailItem>
            <DetailItem label="Started">
              {formatRecoveryDateTime(operation.startedAt) || '—'}
            </DetailItem>
            <DetailItem label="Finished">
              {formatRecoveryDateTime(operation.finishedAt) || '—'}
            </DetailItem>
            <DetailItem label="Cancel requested">
              {formatRecoveryDateTime(operation.cancelRequestedAt) || '—'}
            </DetailItem>
          </dl>
        </section>

        <section className="admin-panel p-5 sm:p-6" aria-labelledby="bulk-operation-items-heading">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2
                id="bulk-operation-items-heading"
                className="text-lg font-semibold text-ink"
              >
                Items
              </h2>
              <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                {items.length
                  ? `Showing ${shownItems.length} of ${items.length} items.`
                  : 'No items have been recorded for this operation.'}
              </p>
            </div>
            {canRetry ? (
              <p className="text-[13px] leading-[18px] text-ink-muted">
                Retry only resets failed items; succeeded and skipped items are
                unchanged.
              </p>
            ) : null}
          </div>

          <div className="mt-4">
            <DataTable
              caption="Bulk operation items"
              columns={itemColumns}
              rows={shownItems}
              rowKey={(item, index) => item.id || `bulk-item-${index}`}
              empty={
                <p className="text-sm leading-[22px] text-ink-muted">
                  No items have been recorded for this operation.
                </p>
              }
              minWidthClass="min-w-[1050px]"
            />
            {items.length > shownItems.length ? (
              <p className="mt-3 text-[13px] leading-[18px] text-ink-muted">
                The API returned {items.length} items; only the first{' '}
                {shownItems.length} are shown here.
              </p>
            ) : null}
          </div>
        </section>

        <RecordAuditTimeline
          resourceType="bulk_operation"
          resourceId={operation.id}
          limit={25}
          title="Operation audit trail"
          description="Creation, approval, cancellation, retry and completion events for this bulk operation."
        />
      </div>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={closeAction}
        title={
          pendingAction === 'cancel'
            ? 'Cancel this operation?'
            : 'Retry failed items?'
        }
        description={
          pendingAction === 'cancel'
            ? 'Cancellation skips pending items. A running operation stops after its current item, and an operation waiting for approval also cancels its approval request.'
            : 'Failed items are reset to pending and the operation is queued again. Succeeded and skipped items are not changed.'
        }
        confirmLabel={
          pendingAction === 'cancel' ? 'Cancel operation' : 'Retry failed items'
        }
        pendingLabel={
          pendingAction === 'cancel'
            ? 'Requesting cancellation…'
            : 'Queueing retry…'
        }
        tone={pendingAction === 'cancel' ? 'danger' : 'default'}
        pending={saving}
        error={actionError}
        onConfirm={submitAction}
      >
        <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
          <p className="text-sm font-medium text-ink">
            {bulkOperationActionLabel(operation.action)}
          </p>
          <p className="mt-1 break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {operation.id}
          </p>
        </div>

        <div className="mt-4">
          <FormField
            id="bulk-operation-action-reason"
            label="Reason"
            optional
            error={reasonErrors.reason}
            hint="Add context for the audit trail (up to 1000 characters)."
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
