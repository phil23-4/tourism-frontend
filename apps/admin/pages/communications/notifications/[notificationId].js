import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import NotificationRetryDialog from '../../../components/notification-outbox/NotificationRetryDialog';
import NotificationStatusBadge from '../../../components/notification-outbox/NotificationStatusBadge';
import {
  Button,
  ErrorState,
  InlineMessage,
  Money,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  formatNotificationDateTime,
  formatNotificationPayload,
  isNotificationId,
  notificationChannelLabel,
  notificationErrorMessage,
  notificationTypeLabel,
} from '../../../lib/notification-outbox';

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

function ReferenceId({ value }) {
  if (!value) return '—';
  return (
    <span className="break-all font-mono text-[12px] leading-[18px]">
      {value}
    </span>
  );
}

function LinkedValue({ label, value }) {
  return (
    <div>
      <dt className="inline text-ink-muted">{label}: </dt>
      <dd className="inline break-words">{value || '—'}</dd>
    </div>
  );
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  const notificationId = String(context.params?.notificationId || '');

  if (!isNotificationId(notificationId)) {
    return { notFound: true };
  }

  return {
    props: {
      ...guard.props,
      notificationId,
    },
  };
}

export default function NotificationDetailPage({ admin, notificationId }) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'notifications.manage');
  const [notification, setNotification] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [staleNotice, setStaleNotice] = useState('');
  const [retryOpen, setRetryOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/notification-outbox/${encodeURIComponent(
            notificationId
          )}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.notification?.id) {
          throw new Error(
            'The API returned an unexpected notification response.'
          );
        }

        setNotification(payload.notification);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.status === 404
            ? notificationErrorMessage('NOTIFICATION_NOT_FOUND')
            : requestError?.message ||
                'We could not load that notification. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [notificationId, reloadKey, router]);

  const refreshDetail = useCallback(
    () => setReloadKey((key) => key + 1),
    []
  );
  const handleUnauthorized = useCallback(
    () => router.replace('/signin'),
    [router]
  );

  const handleRetried = useCallback(() => {
    setRetryOpen(false);
    setStaleNotice('');
    setNotice('Delivery queued for another attempt. The notification will be sent again.');
    setReloadKey((key) => key + 1);
  }, []);

  const handleStale = useCallback((message) => {
    setRetryOpen(false);
    setNotice('');
    setStaleNotice(message);
    setReloadKey((key) => key + 1);
  }, []);

  const openRetry = () => {
    setStaleNotice('');
    setNotice('');
    setRetryOpen(true);
  };

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Notification details"
        description="Delivery metadata, payload, linked records and retry controls for this notification."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading notification…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-8 w-64 max-w-full" />
            <Skeleton className="mt-4 h-4 w-44" />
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

  if (status === 'error' || !notification) {
    return (
      <AdminShell
        admin={admin}
        title="Notification details"
        description="Delivery metadata, payload, linked records and retry controls for this notification."
      >
        <ErrorState
          title="We could not load that notification."
          description={
            error ||
              'The notification may have been removed. Return to the outbox and try again.'
          }
          onRetry={refreshDetail}
        >
          <Link
            href="/communications/notifications"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to notification outbox
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const user = notification.user;
  const booking = notification.booking;
  const payloadText = formatNotificationPayload(notification.payload);
  const retryable = canManage && notification.status === 'failed';
  const userLabel = user.username || user.email || 'View user';
  const bookingLabel = booking.id
    ? `Booking ${String(booking.id).slice(-8).toUpperCase()}`
    : 'Booking';

  return (
    <AdminShell
      admin={admin}
      title="Notification details"
      description="Delivery metadata, payload, linked records and retry controls for this notification."
    >
      <Link
        href="/communications/notifications"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to notification outbox
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      {staleNotice ? (
        <InlineMessage tone="warning" className="mt-4">
          {staleNotice}
        </InlineMessage>
      ) : null}

      <div className="mt-6 space-y-6">
        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="notification-detail-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0">
              <p className="admin-eyebrow">Notification</p>
              <h2
                id="notification-detail-heading"
                className="mt-2 break-words text-xl font-semibold text-ink sm:text-2xl"
              >
                {notificationTypeLabel(notification.type)}
              </h2>
              <p className="mt-1 break-all font-mono text-[12px] leading-[18px] text-ink-muted">
                {notification.id}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <NotificationStatusBadge status={notification.status} />
                <span className="text-[13px] text-ink-muted">
                  {notificationChannelLabel(notification.channel)}
                </span>
                <span className="text-[13px] text-ink-muted" aria-hidden="true">
                  ·
                </span>
                <span className="break-all text-[13px] text-ink-muted">
                  {notification.template || '—'}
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
              {retryable ? (
                <Button size="sm" onClick={openRetry}>
                  Retry delivery
                </Button>
              ) : null}
            </div>
          </div>

          {notification.status !== 'failed' ? (
            <InlineMessage tone="info" className="mt-5">
              Only failed deliveries can be retried.
            </InlineMessage>
          ) : null}

          {notification.status === 'failed' && !canManage ? (
            <InlineMessage tone="info" className="mt-5">
              You can view this notification but need
              notifications.manage to retry a failed delivery.
            </InlineMessage>
          ) : null}
        </section>

        {notification.lastError ? (
          <section
            className="rounded-2xl border border-danger-border bg-danger-panel p-5 sm:p-6"
            aria-labelledby="notification-error-heading"
          >
            <h2
              id="notification-error-heading"
              className="text-lg font-semibold"
            >
              Last delivery error
            </h2>
            <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-paper p-3 font-mono text-xs leading-[18px] text-ink-soft">
              {notification.lastError}
            </pre>
          </section>
        ) : null}

        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="notification-metadata-heading"
        >
          <h2
            id="notification-metadata-heading"
            className="text-lg font-semibold"
          >
            Delivery metadata
          </h2>

          <dl className="mt-5 grid gap-5 border-t border-line-soft pt-5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem label="Notification id">
              <ReferenceId value={notification.id} />
            </DetailItem>
            <DetailItem label="Type">
              <span>{notificationTypeLabel(notification.type)}</span>
              {notification.type ? (
                <span className="mt-0.5 block break-all font-mono text-[12px] font-normal text-ink-muted">
                  {notification.type}
                </span>
              ) : null}
            </DetailItem>
            <DetailItem label="Status">
              <NotificationStatusBadge status={notification.status} />
            </DetailItem>
            <DetailItem label="Channel">
              {notificationChannelLabel(notification.channel)}
            </DetailItem>
            <DetailItem label="Recipient">
              <span className="break-all">{notification.recipient || '—'}</span>
            </DetailItem>
            <DetailItem label="Template">
              <ReferenceId value={notification.template} />
            </DetailItem>
            <DetailItem label="Locale">
              {notification.locale || '—'}
            </DetailItem>
            <DetailItem label="Respect preferences">
              {notification.respectPreferences === null
                ? '—'
                : notification.respectPreferences
                  ? 'Yes'
                  : 'No'}
            </DetailItem>
            <DetailItem label="Attempts">
              <span className="tabular-nums">{notification.attempts}</span>
            </DetailItem>
            <DetailItem label="Max attempts">
              <span className="tabular-nums">
                {notification.maxAttempts === null
                  ? '—'
                  : notification.maxAttempts}
              </span>
            </DetailItem>
            <DetailItem label="Retry count">
              <span className="tabular-nums">{notification.retryCount}</span>
            </DetailItem>
            <DetailItem label="Next attempt at">
              {formatNotificationDateTime(notification.nextAttemptAt)}
            </DetailItem>
            <DetailItem label="Last retry at">
              {formatNotificationDateTime(notification.lastRetryAt)}
            </DetailItem>
            <DetailItem label="Sent at">
              {formatNotificationDateTime(notification.sentAt)}
            </DetailItem>
            <DetailItem label="Locked at">
              {formatNotificationDateTime(notification.lockedAt)}
            </DetailItem>
            <DetailItem label="Lock id">
              <ReferenceId value={notification.lockId} />
            </DetailItem>
            <DetailItem label="Dedupe key">
              <ReferenceId value={notification.dedupeKey} />
            </DetailItem>
            <DetailItem label="Created at">
              {formatNotificationDateTime(notification.createdAt)}
            </DetailItem>
            <DetailItem label="Updated at">
              {formatNotificationDateTime(notification.updatedAt)}
            </DetailItem>
            <DetailItem label="Last error">
              {notification.lastError
                ? 'See the delivery error panel.'
                : '—'}
            </DetailItem>
          </dl>
        </section>

        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="notification-links-heading"
        >
          <h2
            id="notification-links-heading"
            className="text-lg font-semibold"
          >
            Linked records
          </h2>

          <div className="mt-5 grid gap-5 border-t border-line-soft pt-5 sm:grid-cols-2">
            <div className="min-w-0">
              <p className="admin-eyebrow">User</p>
              {user.id ? (
                <>
                  <p className="mt-2 break-words text-sm leading-[22px]">
                    <Link
                      href={`/people/${encodeURIComponent(user.id)}`}
                      className="font-medium text-ink underline underline-offset-4"
                    >
                      {userLabel}
                    </Link>
                  </p>
                  <p className="mt-0.5 break-all font-mono text-[12px] leading-[18px] text-ink-muted">
                    {user.id}
                  </p>
                  <dl className="mt-3 space-y-1.5 text-[13px] leading-[18px] text-ink-soft">
                    <LinkedValue label="Email" value={user.email} />
                    <LinkedValue label="Role" value={user.role} />
                  </dl>
                </>
              ) : (
                <p className="mt-2 text-sm leading-[22px] text-ink-muted">
                  No user is linked to this notification.
                </p>
              )}
            </div>

            <div className="min-w-0">
              <p className="admin-eyebrow">Booking</p>
              {booking.id ? (
                <>
                  <p className="mt-2 break-words text-sm leading-[22px]">
                    <Link
                      href={`/bookings/${encodeURIComponent(booking.id)}`}
                      className="font-medium text-ink underline underline-offset-4"
                    >
                      {bookingLabel}
                    </Link>
                  </p>
                  <p className="mt-0.5 break-all font-mono text-[12px] leading-[18px] text-ink-muted">
                    {booking.id}
                  </p>
                  <dl className="mt-3 space-y-1.5 text-[13px] leading-[18px] text-ink-soft">
                    <LinkedValue label="Status" value={booking.status} />
                    <LinkedValue
                      label="Payment status"
                      value={booking.paymentStatus}
                    />
                    <LinkedValue
                      label="Departure"
                      value={formatNotificationDateTime(
                        booking.departureDate
                      )}
                    />
                    <div>
                      <dt className="inline text-ink-muted">Total: </dt>
                      <dd className="inline break-words">
                        {booking.totalPriceMinor === null ? (
                          '—'
                        ) : (
                          <Money
                            amount={booking.totalPriceMinor}
                            currency={booking.currency || 'USD'}
                            minor
                          />
                        )}
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                <p className="mt-2 text-sm leading-[22px] text-ink-muted">
                  No booking is linked to this notification.
                </p>
              )}
            </div>
          </div>
        </section>

        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="notification-payload-heading"
        >
          <h2
            id="notification-payload-heading"
            className="text-lg font-semibold"
          >
            Payload
          </h2>

          {payloadText ? (
            <pre className="mt-4 max-h-[480px] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-surface-muted p-3 font-mono text-xs leading-[18px] text-ink-soft">
              {payloadText}
            </pre>
          ) : (
            <p className="mt-3 text-sm leading-[22px] text-ink-muted">
              No payload was recorded for this notification.
            </p>
          )}
        </section>
      </div>

      {retryable ? (
        <NotificationRetryDialog
          open={retryOpen}
          notification={notification}
          onClose={() => setRetryOpen(false)}
          onRetried={handleRetried}
          onUnauthorized={handleUnauthorized}
          onStale={handleStale}
        />
      ) : null}
    </AdminShell>
  );
}
