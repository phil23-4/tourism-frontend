import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import RecordAuditTimeline from '../../../components/audit/RecordAuditTimeline';
import { ApprovalStatusBadge } from '../../../components/operations/ApprovalBadges';
import {
  Button,
  ConfirmDialog,
  ErrorState,
  FormField,
  InlineMessage,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  approvalActionLabel,
  validateApprovalDecisionInput,
} from '../../../lib/approvals';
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

function actorId(value) {
  if (!value) return '';
  if (typeof value === 'object') return String(value.id || value._id || '');
  return String(value);
}

function ActorLink({ value }) {
  const id = actorId(value);

  if (!id) return '—';

  const label =
    value && typeof value === 'object' ? userDisplayName(value) : `Administrator ${shortId(id)}`;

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

function voteActorId(vote) {
  return actorId(vote?.user);
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  const approvalId = String(context.params?.approvalId || '');

  if (!isObjectId(approvalId)) return { notFound: true };

  return {
    props: {
      ...guard.props,
      approvalId,
    },
  };
}

export default function ApprovalDetailPage({ admin, approvalId }) {
  const router = useRouter();
  const canDecide = hasPermission(admin, 'approvals.decide');
  const adminId = actorId(admin);
  const [approval, setApproval] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [decision, setDecision] = useState(null);
  const [reason, setReason] = useState('');
  const [reasonErrors, setReasonErrors] = useState({});
  const [decisionError, setDecisionError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/approvals/${encodeURIComponent(approvalId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.approval?.id) {
          throw new Error('The API returned an unexpected approval response.');
        }

        setApproval(payload.approval);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.status === 404
            ? 'That approval request was not found. It may have been removed.'
            : requestError?.message ||
                'We could not load that approval request. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [approvalId, reloadKey, router]);

  const refreshDetail = useCallback(
    () => setReloadKey((key) => key + 1),
    []
  );

  const openDecision = (nextDecision) => {
    setDecision(nextDecision);
    setReason('');
    setReasonErrors({});
    setDecisionError('');
  };

  const closeDecision = () => {
    if (saving) return;
    setDecision(null);
    setReason('');
    setReasonErrors({});
    setDecisionError('');
  };

  const submitDecision = async () => {
    if (!decision || saving) return;

    const validation = validateApprovalDecisionInput(
      { reason },
      decision
    );

    if (!validation.valid) {
      setReasonErrors(validation.errors);
      return;
    }

    setReasonErrors({});
    setDecisionError('');
    setSaving(true);

    try {
      await adminRequest(
        `/api/admin/approvals/${encodeURIComponent(approvalId)}/${decision}`,
        {
          method: 'POST',
          body: validation.value,
        }
      );

      setSaving(false);
      setDecision(null);
      setReason('');
      setNotice(
        decision === 'approve'
          ? 'Your approval has been recorded.'
          : 'The approval request has been rejected.'
      );
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setSaving(false);

      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setDecisionError(
        requestError?.message ||
          'We could not record that decision. Please try again.'
      );
    }
  };

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Approval request"
        description="Review the request, its recorded approvals and its audit trail."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading approval request…</p>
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

  if (status === 'error' || !approval) {
    return (
      <AdminShell
        admin={admin}
        title="Approval request"
        description="Review the request, its recorded approvals and its audit trail."
      >
        <ErrorState
          title="We could not load that approval request."
          description={
            error || 'The approval request may have been removed. Try again.'
          }
          onRetry={refreshDetail}
        >
          <Link
            href="/operations/approvals"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to approvals
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const votes = Array.isArray(approval.approvals) ? approval.approvals : [];
  const requiredApprovals = Math.max(1, Number(approval.requiredApprovals) || 1);
  const requestedById = actorId(approval.requestedBy);
  const isOwnRequest = Boolean(adminId && requestedById === adminId);
  const ownVote = votes.some((vote) => voteActorId(vote) === adminId);
  const pending = approval.status === 'pending';
  const canAct = pending && canDecide && !isOwnRequest && !ownVote;
  const payloadText = JSON.stringify(approval.payload || {}, null, 2);

  return (
    <AdminShell
      admin={admin}
      title="Approval request"
      description="Review the request, its recorded approvals and its audit trail."
    >
      <Link
        href="/operations/approvals"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to approvals
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="mt-6 space-y-6">
        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="approval-detail-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0">
              <p className="admin-eyebrow">Approval request</p>
              <h2
                id="approval-detail-heading"
                className="mt-2 break-words text-xl font-semibold text-ink sm:text-2xl"
              >
                {approvalActionLabel(approval.action)}
              </h2>
              <p className="mt-1 break-all font-mono text-[12px] leading-[18px] text-ink-muted">
                {approval.id}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <ApprovalStatusBadge status={approval.status} />
                <span className="text-[13px] text-ink-muted">
                  {resourceTypeLabel(approval.resourceType)}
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
              {canAct ? (
                <>
                  <Button size="sm" onClick={() => openDecision('approve')}>
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger-subtle"
                    onClick={() => openDecision('reject')}
                  >
                    Reject
                  </Button>
                </>
              ) : null}
            </div>
          </div>

          {pending && isOwnRequest ? (
            <InlineMessage tone="warning" className="mt-5">
              You requested this change. A different administrator must approve
              or reject it — the four-eyes rule prevents self-approval.
            </InlineMessage>
          ) : null}

          {pending && canDecide && !isOwnRequest && !ownVote ? (
            <InlineMessage tone="info" className="mt-5">
              This request needs {requiredApprovals}{' '}
              {requiredApprovals === 1 ? 'approval' : 'approvals'};{' '}
              {votes.length} recorded so far. You are signed in as a different
              administrator and can decide it.
            </InlineMessage>
          ) : null}

          {pending && ownVote ? (
            <InlineMessage tone="info" className="mt-5">
              You have already approved this request.{' '}
              {votes.length < requiredApprovals
                ? 'It is waiting for an additional administrator.'
                : 'The decision is being finalised.'}
            </InlineMessage>
          ) : null}

          {pending && !canDecide && !isOwnRequest ? (
            <InlineMessage tone="info" className="mt-5">
              Your role can view this request but not decide it. The
              <code className="mx-1 font-mono text-[12px]">
                approvals.decide
              </code>
              permission is required.
            </InlineMessage>
          ) : null}

          {!pending ? (
            <InlineMessage tone="info" className="mt-5">
              This request is {approval.status} and no longer accepts
              decisions.
            </InlineMessage>
          ) : null}

          <dl className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <DetailItem label="Requested by">
              <ActorLink value={approval.requestedBy} />
            </DetailItem>
            <DetailItem label="Requested">
              {formatRecoveryDateTime(approval.createdAt) || '—'}
            </DetailItem>
            <DetailItem label="Expires">
              {formatRecoveryDateTime(approval.expiresAt) || '—'}
            </DetailItem>
            <DetailItem label="Approvals">
              <span className="tabular-nums">
                {votes.length} / {requiredApprovals}
              </span>
            </DetailItem>
            <DetailItem label="Decided by">
              {approval.decidedBy ? (
                <ActorLink value={approval.decidedBy} />
              ) : (
                '—'
              )}
            </DetailItem>
            <DetailItem label="Decided">
              {formatRecoveryDateTime(approval.decidedAt) || '—'}
            </DetailItem>
            <DetailItem label="Decision reason">
              {approval.decisionReason || '—'}
            </DetailItem>
            <DetailItem label="Operation">
              {approval.operation ? (
                hasPermission(admin, 'operations.read') ? (
                  <Link
                    href={`/operations/bulk-operations/${encodeURIComponent(
                      approval.operation
                    )}`}
                    className="break-all font-mono text-[12px] underline underline-offset-4"
                  >
                    {approval.operation}
                  </Link>
                ) : (
                  <span className="break-all font-mono text-[12px]">
                    {approval.operation}
                  </span>
                )
              ) : (
                '—'
              )}
            </DetailItem>
            <DetailItem label="Request reason">
              {approval.reason || '—'}
            </DetailItem>
            <DetailItem label="Resource IDs">
              {Array.isArray(approval.resourceIds) &&
              approval.resourceIds.length ? (
                <ul className="space-y-1">
                  {approval.resourceIds.map((id) => (
                    <li key={id} className="break-all font-mono text-[12px]">
                      {id}
                    </li>
                  ))}
                </ul>
              ) : (
                '—'
              )}
            </DetailItem>
            <DetailItem label="Payload hash">
              <span className="break-all font-mono text-[12px]">
                {approval.payloadHash || '—'}
              </span>
            </DetailItem>
            <DetailItem label="Required approvals">
              <span className="tabular-nums">{requiredApprovals}</span>
            </DetailItem>
          </dl>

          <details className="mt-6">
            <summary className="cursor-pointer text-sm font-medium text-ink">
              Request payload
            </summary>
            <pre className="mt-3 max-h-[360px] overflow-auto rounded-xl bg-surface-muted p-4 text-[12px] leading-[18px] text-ink-soft">
              {payloadText}
            </pre>
          </details>
        </section>

        <section className="admin-panel p-5 sm:p-6" aria-labelledby="approval-votes-heading">
          <h2
            id="approval-votes-heading"
            className="text-lg font-semibold text-ink"
          >
            Recorded approvals
          </h2>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            Each approval is recorded against an administrator who is different
            from the requester.
          </p>

          {votes.length === 0 ? (
            <p className="mt-4 text-sm leading-[22px] text-ink-muted">
              No approvals have been recorded yet.
            </p>
          ) : (
            <ol className="mt-4 space-y-3">
              {votes.map((vote, index) => (
                <li
                  key={`${voteActorId(vote)}-${index}`}
                  className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line-soft pb-3 last:border-b-0 last:pb-0"
                >
                  <ActorLink value={vote.user} />
                  <span className="text-[12px] leading-[18px] text-ink-muted">
                    {formatRecoveryDateTime(vote.at) || '—'}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <RecordAuditTimeline
          resourceType="approval_request"
          resourceId={approval.id}
          limit={25}
          title="Approval audit trail"
          description="Request, vote, decision and expiry events for this approval request."
        />
      </div>

      <ConfirmDialog
        open={Boolean(decision)}
        onClose={closeDecision}
        title={decision === 'approve' ? 'Approve this request?' : 'Reject this request?'}
        description={
          decision === 'approve'
            ? 'This records your approval. Once the required number of approvals is reached, the linked operation is queued to run.'
            : 'Rejecting marks the request as rejected and skips the linked operation’s pending items. It cannot be approved afterwards.'
        }
        confirmLabel={decision === 'approve' ? 'Approve request' : 'Reject request'}
        pendingLabel={decision === 'approve' ? 'Recording approval…' : 'Rejecting request…'}
        tone={decision === 'reject' ? 'danger' : 'default'}
        pending={saving}
        error={decisionError}
        onConfirm={submitDecision}
      >
        <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
          <p className="text-sm font-medium text-ink">
            {approvalActionLabel(approval.action)}
          </p>
          <p className="mt-1 break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {approval.id}
          </p>
        </div>

        <div className="mt-4">
          <FormField
            id="approval-decision-reason"
            label="Reason"
            optional={decision === 'approve'}
            required={decision === 'reject'}
            error={reasonErrors.reason}
            hint={
              decision === 'reject'
                ? 'Explain why this request is being rejected (up to 1000 characters).'
                : 'Optional context for the audit trail (up to 1000 characters).'
            }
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
                  setDecisionError('');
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
