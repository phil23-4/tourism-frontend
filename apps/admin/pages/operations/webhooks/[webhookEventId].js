import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import RecordAuditTimeline from '../../../components/audit/RecordAuditTimeline';
import WebhookStatusBadge from '../../../components/webhooks/WebhookStatusBadge';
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
  canReplayWebhookEvent,
  hasWebhookPayload,
  isWebhookEventId,
  normalizeWebhookEvent,
  validateWebhookReplayInput,
  webhookErrorMessage,
  webhookPayloadBytes,
  webhookPayloadPreview,
  webhookProviderLabel,
  webhookStatusLabel,
} from '../../../lib/webhooks';
import {
  formatRecoveryDateTime,
  isObjectId,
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

function relationId(value) {
  if (!value) return '';
  if (typeof value === 'object') return String(value.id || value._id || '');
  return String(value);
}

function typeLabel(type) {
  if (!type) return 'Unknown event';
  return String(type)
    .replace(/[._]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  const webhookEventId = String(context.params?.webhookEventId || '');

  if (!isWebhookEventId(webhookEventId)) return { notFound: true };

  return {
    props: {
      ...guard.props,
      webhookEventId,
    },
  };
}

export default function WebhookDetailPage({ admin, webhookEventId }) {
  const router = useRouter();
  const canReplayPermission = hasPermission(admin, 'webhooks.replay');
  const [event, setEvent] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [replayOpen, setReplayOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonErrors, setReasonErrors] = useState({});
  const [replayError, setReplayError] = useState('');
  const [replaying, setReplaying] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/webhooks/${encodeURIComponent(webhookEventId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.webhookEvent || typeof payload.webhookEvent !== 'object') {
          throw new Error(
            'The API returned an unexpected webhook event response.'
          );
        }

        setEvent(normalizeWebhookEvent(payload.webhookEvent));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.status === 404
            ? 'That webhook event was not found. It may have been removed.'
            : webhookErrorMessage(
                requestError?.errorCode,
                requestError?.message ||
                  'We could not load that webhook event. Please try again.'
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
  }, [reloadKey, router, webhookEventId]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  const openReplay = () => {
    setReason('');
    setReasonErrors({});
    setReplayError('');
    setReplayOpen(true);
  };

  const closeReplay = () => {
    if (replaying) return;
    setReplayOpen(false);
    setReason('');
    setReasonErrors({});
    setReplayError('');
  };

  const submitReplay = async () => {
    if (replaying) return;

    const validation = validateWebhookReplayInput({ reason });

    if (!validation.valid) {
      setReasonErrors(validation.errors);
      return;
    }

    setReasonErrors({});
    setReplayError('');
    setReplaying(true);

    try {
      const payload = await adminRequest(
        `/api/admin/webhooks/${encodeURIComponent(webhookEventId)}/replay`,
        {
          method: 'POST',
          body: validation.value,
        }
      );
      const updated = payload?.webhookEvent;

      setReplaying(false);
      setReplayOpen(false);
      setReason('');
      setNotice(
        updated?.status === 'processed'
          ? 'Webhook event replayed and processed.'
          : updated?.status === 'ignored'
            ? 'Webhook event replayed; the processor ignored it.'
            : `Webhook event replayed (status: ${webhookStatusLabel(updated?.status)}).`
      );
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setReplaying(false);

      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setReplayError(
        webhookErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not replay that webhook event. Please try again.'
        )
      );
    }
  };

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Webhook event"
        description="Inspect an inbound webhook event, its processing attempts, retained payload and replay history."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading webhook event…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-8 w-80 max-w-full" />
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

  if (status === 'error' || !event) {
    return (
      <AdminShell
        admin={admin}
        title="Webhook event"
        description="Inspect an inbound webhook event, its processing attempts, retained payload and replay history."
      >
        <ErrorState
          title="We could not load that webhook event."
          description={error || 'The webhook event may have been removed. Try again.'}
          onRetry={refresh}
        >
          <Link
            href="/operations/webhooks"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to webhooks
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const hasPayload = hasWebhookPayload(event);
  const replayable = canReplayWebhookEvent(event);
  const canReplay = canReplayPermission && replayable;
  const payment = event.payment && typeof event.payment === 'object' ? event.payment : null;
  const paymentId = relationId(event.payment);
  const lastReplayedById = relationId(event.lastReplayedBy);
  const payloadBytes = webhookPayloadBytes(event);
  const payloadPreview = hasPayload ? webhookPayloadPreview(event) : '';

  return (
    <AdminShell
      admin={admin}
      title="Webhook event"
      description="Inspect an inbound webhook event, its processing attempts, retained payload and replay history."
    >
      <Link
        href="/operations/webhooks"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to webhooks
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="mt-6 space-y-6">
        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="webhook-detail-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="admin-eyebrow">Webhook event</p>
              <h2
                id="webhook-detail-heading"
                className="mt-2 break-words text-xl font-semibold text-ink sm:text-2xl"
              >
                {typeLabel(event.type)}
              </h2>
              <p className="mt-1 break-all font-mono text-[12px] leading-[18px] text-ink-muted">
                {event.eventId || event.id}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <WebhookStatusBadge status={event.status} />
                <span className="text-[13px] text-ink-muted">
                  {webhookProviderLabel(event.provider)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                loading={status === 'loading'}
                onClick={refresh}
              >
                Refresh
              </Button>
              {canReplay ? (
                <Button size="sm" onClick={openReplay}>
                  Replay failed event
                </Button>
              ) : null}
            </div>
          </div>

          {event.error ? (
            <InlineMessage tone="error" className="mt-4">
              {event.error}
            </InlineMessage>
          ) : null}

          {event.status === 'failed' && !hasPayload ? (
            <InlineMessage tone="info" className="mt-4">
              This failed event has no retained raw payload, so it cannot be
              replayed. Only events with a retained payload can be re-run.
            </InlineMessage>
          ) : null}

          {event.status === 'failed' && hasPayload && !canReplayPermission ? (
            <InlineMessage tone="info" className="mt-4">
              Your role can view this event but cannot replay it. The{' '}
              <code className="font-mono text-[12px]">webhooks.replay</code>{' '}
              permission is required.
            </InlineMessage>
          ) : null}

          {event.status !== 'failed' && canReplayPermission ? (
            <InlineMessage tone="info" className="mt-4">
              Only failed events can be replayed. This event is currently{' '}
              {webhookStatusLabel(event.status).toLowerCase()}.
            </InlineMessage>
          ) : null}

          <dl className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <DetailItem label="Provider">
              {webhookProviderLabel(event.provider)}
              <span className="block font-mono text-[12px] leading-[18px] text-ink-muted">
                {event.provider || '—'}
              </span>
            </DetailItem>
            <DetailItem label="Provider event ID">
              <span className="break-all font-mono text-[12px]">
                {event.eventId || '—'}
              </span>
            </DetailItem>
            <DetailItem label="Event type">
              <span className="break-all font-mono text-[12px]">
                {event.type || '—'}
              </span>
            </DetailItem>
            <DetailItem label="Attempts">
              <span className="tabular-nums">{event.attempts ?? 0}</span>
            </DetailItem>
            <DetailItem label="Replays">
              <span className="tabular-nums">{event.replayCount ?? 0}</span>
            </DetailItem>
            <DetailItem label="Status">
              {webhookStatusLabel(event.status)}
            </DetailItem>
            <DetailItem label="Processed at">
              {formatRecoveryDateTime(event.processedAt) || '—'}
            </DetailItem>
            <DetailItem label="Last replayed at">
              {formatRecoveryDateTime(event.lastReplayedAt) || '—'}
            </DetailItem>
            <DetailItem label="Last replayed by">
              {lastReplayedById && isObjectId(lastReplayedById) ? (
                <Link
                  href={`/people/${encodeURIComponent(lastReplayedById)}`}
                  className="font-mono text-[12px] text-ink underline underline-offset-4"
                >
                  {shortId(lastReplayedById, 8)}
                </Link>
              ) : (
                '—'
              )}
            </DetailItem>
            <DetailItem label="Expires">
              {formatRecoveryDateTime(event.expireAt) || '—'}
            </DetailItem>
            <DetailItem label="Payload hash">
              <span className="break-all font-mono text-[12px]">
                {event.payloadHash || '—'}
              </span>
            </DetailItem>
            <DetailItem label="Payment">
              {paymentId ? (
                <Link
                  href={`/finance/payments/${encodeURIComponent(paymentId)}`}
                  className="font-medium text-ink underline underline-offset-4"
                >
                  {payment?.reference || shortId(paymentId, 8)}
                </Link>
              ) : (
                '—'
              )}
              {payment?.status ? (
                <span className="block text-[12px] leading-[18px] text-ink-muted">
                  {payment.status}
                </span>
              ) : null}
            </DetailItem>
            <DetailItem label="Gift card order">
              <span className="break-all font-mono text-[12px]">
                {relationId(event.giftCardOrder) || '—'}
              </span>
            </DetailItem>
          </dl>
        </section>

        <section className="admin-panel p-5 sm:p-6" aria-labelledby="webhook-payload-heading">
          <h2
            id="webhook-payload-heading"
            className="text-lg font-semibold text-ink"
          >
            Raw payload
          </h2>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            Retained provider payload used for replay. It may contain
            customer or payment details; handle it as sensitive data.
          </p>

          {hasPayload ? (
            <>
              <p className="mt-3 text-[13px] leading-[18px] text-ink-muted">
                Stored payload: {payloadBytes.toLocaleString('en-US')} bytes.
              </p>
              <pre className="mt-3 max-h-[480px] overflow-auto rounded-xl bg-surface-muted p-4 text-[12px] leading-[18px] text-ink-soft">
                {payloadPreview}
              </pre>
            </>
          ) : (
            <InlineMessage tone="info" className="mt-4">
              No raw payload is retained for this event. Replay is available
              only when the original payload is still stored.
            </InlineMessage>
          )}
        </section>

        <RecordAuditTimeline
          key={`${event.id}-${reloadKey}`}
          resourceType="webhook_event"
          resourceId={event.id}
          limit={25}
          title="Webhook audit trail"
          description="Received, replayed and replay-failed events for this webhook."
        />
      </div>

      <ConfirmDialog
        open={replayOpen}
        onClose={closeReplay}
        title="Replay this webhook event?"
        description="Replay runs the original provider processor against the retained payload without re-verifying the original signature. It increments the attempt and replay counters and records an audit event."
        confirmLabel="Replay event"
        pendingLabel="Replaying webhook…"
        pending={replaying}
        error={replayError}
        onConfirm={submitReplay}
      >
        <div className="rounded-2xl border border-line-soft bg-surface-raised p-4">
          <p className="text-sm font-medium text-ink">
            {typeLabel(event.type)}
          </p>
          <p className="mt-1 break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {event.eventId || event.id}
          </p>
          <p className="mt-2 text-[13px] leading-[18px] text-ink-muted">
            This event has {payloadBytes.toLocaleString('en-US')} bytes of
            retained payload.
          </p>
        </div>

        <div className="mt-4">
          <FormField
            id="webhook-replay-reason"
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
                  setReplayError('');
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
