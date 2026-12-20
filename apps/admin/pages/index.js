import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../components/AdminShell';
import OperationalOverview from '../components/overview/OperationalOverview';
import PeriodPerformance from '../components/overview/PeriodPerformance';
import {
  Button,
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../components/ui';
import { adminRequest } from '../lib/admin-client';
import { hasPermission } from '../lib/permissions';
import { requireAdminPage } from '../lib/admin-page';
import {
  OVERVIEW_ACTIVITY_LIMIT,
  bookingStatusRows,
  paymentStatusGroups,
  payoutStatusRows,
  roleBreakdownText,
} from '../lib/overview';
import {
  formatRecoveryDateTime,
  resourceTypeLabel,
  shortId,
} from '../lib/recovery';
import {
  DEFAULT_ROLES,
  normalizeRoles,
  userDisplayName,
} from '../lib/users';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function number(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function OverviewSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <p className="sr-only">Loading overview…</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="admin-panel p-5">
            <Skeleton className="h-2.5 w-20" />
            <Skeleton className="mt-4 h-8 w-24" />
            <Skeleton className="mt-3 h-3 w-40 max-w-full" />
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {[0, 1].map((index) => (
            <div key={index} className="admin-panel p-5 sm:p-6">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="mt-4 h-3 w-64 max-w-full" />
              <Skeleton className="mt-5 h-20 w-full" />
            </div>
          ))}
        </div>
        <div className="space-y-6">
          {[0, 1].map((index) => (
            <div key={index} className="admin-panel p-5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="mt-4 h-16 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function KpiCard({ href, label, value, supporting }) {
  return (
    <Link
      href={href}
      className="group block rounded-2xl border border-line-soft bg-paper p-5 transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20 sm:p-6"
    >
      <p className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </p>
      <p className="mt-3 text-[30px] font-semibold leading-none tabular-nums text-ink">
        {number(value)}
      </p>
      <p className="mt-2 text-[12px] leading-[18px] text-ink-muted">
        {supporting || '—'}
      </p>
    </Link>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="tabular-nums font-medium text-ink">{number(value)}</dd>
    </div>
  );
}

export default function OverviewPage({ admin }) {
  const router = useRouter();
  const [summary, setSummary] = useState(null);
  const [summaryStatus, setSummaryStatus] = useState('loading');
  const [summaryError, setSummaryError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [notificationsStatus, setNotificationsStatus] = useState('loading');
  const [notificationsError, setNotificationsError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [roles, setRoles] = useState(DEFAULT_ROLES);

  useEffect(() => {
    let active = true;

    adminRequest('/api/admin/roles')
      .then((payload) => {
        if (active && Array.isArray(payload?.roles)) {
          setRoles(normalizeRoles(payload.roles));
        }
      })
      .catch(() => {
        // The overview summary still renders with built-in fallback labels.
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setSummaryStatus('loading');
      setSummaryError('');

      try {
        const payload = await adminRequest('/api/admin/summary', {
          signal: controller.signal,
        });

        if (!active) return;

        if (!payload?.summary) {
          throw new Error(
            'The API returned an unexpected overview response.'
          );
        }

        setSummary(payload.summary);
        setSummaryStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setSummaryError(
          requestError?.message ||
            'We could not load the overview. Please try again.'
        );
        setSummaryStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, router]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setNotificationsStatus('loading');
      setNotificationsError('');

      try {
        const payload = await adminRequest(
          `/api/admin/notifications?page=1&limit=${OVERVIEW_ACTIVITY_LIMIT}`,
          { signal: controller.signal }
        );

        if (!active) return;

        setNotifications(
          Array.isArray(payload?.notifications)
            ? payload.notifications
            : []
        );
        setNotificationsStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setNotificationsError(
          requestError?.message ||
            'We could not load recent activity. Please try again.'
        );
        setNotificationsStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, router]);

  if (summaryStatus === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Overview"
        description="Operations at a glance."
      >
        <OverviewSkeleton />
      </AdminShell>
    );
  }

  if (summaryStatus === 'error' || !summary) {
    return (
      <AdminShell
        admin={admin}
        title="Overview"
        description="Operations at a glance."
      >
        <ErrorState
          title="We could not load the overview."
          description={
            summaryError ||
            'The admin summary is unavailable. Please try again.'
          }
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </AdminShell>
    );
  }

  const users = summary.users || {};
  const bookings = summary.bookings || {};
  const payments = summary.payments || {};
  const payouts = summary.payouts || {};
  const reviews = summary.reviews || {};
  const restoreRequests = summary.restoreRequests || {};
  const notificationCounts = summary.notifications || {};
  const payoutAccounts = payouts.accounts || {};
  const bookingRows = bookingStatusRows(bookings);
  const paymentGroups = paymentStatusGroups(payments);
  const payoutRows = payoutStatusRows(payouts);
  const roleBreakdown = roleBreakdownText(users, roles);
  const confirmedBookings = number(bookings.byStatus?.confirmed);
  const pendingBookings = number(bookings.byStatus?.pending);
  const paidPayouts = number(payouts.byStatus?.paid);

  const attentionItems = [
    {
      label: 'Pending review reports',
      count: number(reviews.pendingReports),
      href: '/reviews/reports',
    },
    {
      label: 'Flagged reviews',
      count: number(reviews.flagged),
      href: '/reviews',
    },
    {
      label: 'Pending restore requests',
      count: number(restoreRequests.pending),
      href: '/recovery/restore-requests?status=pending',
    },
    {
      label: 'Restricted payout accounts',
      count: number(payoutAccounts.restricted),
      href: '/finance/payout-accounts',
    },
    {
      label: 'Failed notifications',
      count: number(notificationCounts.failed),
      href: hasPermission(admin, 'notifications.read')
        ? '/communications/notifications?status=failed'
        : null,
    },
  ].filter((item) => item.count > 0);

  return (
    <AdminShell
      admin={admin}
      title="Overview"
      description="Operations at a glance."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={
            summaryStatus === 'loading' ||
            notificationsStatus === 'loading'
          }
          onClick={() => setReloadKey((key) => key + 1)}
        >
          Refresh
        </Button>
      }
    >
      {router.query.access === 'denied' ? (
        <InlineMessage tone="warning" className="mb-4">
          Your role does not have access to that page. Navigation and actions
          now follow your effective permissions.
        </InlineMessage>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          href="/people"
          label="People"
          value={users.total}
          supporting={roleBreakdown || 'No accounts yet'}
        />
        <KpiCard
          href="/bookings"
          label="Bookings"
          value={bookings.total}
          supporting={
            number(bookings.total) > 0
              ? `${confirmedBookings} confirmed · ${pendingBookings} pending`
              : 'No bookings yet'
          }
        />
        <KpiCard
          href="/finance/payments"
          label="Payments"
          value={payments.total}
          supporting={
            number(payments.total) > 0
              ? `${paymentGroups.settled} settled · ${paymentGroups.inFlight} in flight`
              : 'No payments yet'
          }
        />
        <KpiCard
          href="/finance/payouts"
          label="Payouts"
          value={payouts.total}
          supporting={
            number(payouts.total) > 0 || number(payoutAccounts.total) > 0
              ? `${paidPayouts} paid · ${number(
                  payoutAccounts.active
                )} active accounts`
              : 'No payouts or accounts yet'
          }
        />
      </div>

      {hasPermission(admin, 'analytics.read') ? (
        <div className="mt-6">
          <PeriodPerformance reloadKey={reloadKey} />
        </div>
      ) : null}

      <div className="mt-6">
        <OperationalOverview reloadKey={reloadKey} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section className="admin-panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Bookings by status</h2>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  Live totals across the booking queue.
                </p>
              </div>
              <Link
                href="/bookings"
                className="text-sm font-medium text-ink underline underline-offset-4"
              >
                Open bookings
              </Link>
            </div>

            {number(bookings.total) > 0 ? (
              <ul className="mt-5 space-y-4">
                {bookingRows.map((row) => (
                  <li key={row.status}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-ink">{row.label}</span>
                      <span className="text-sm tabular-nums text-ink-muted">
                        {row.count}
                      </span>
                    </div>
                    <div
                      className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded-full bg-ink"
                        style={{ width: `${row.percent}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 text-sm leading-[22px] text-ink-muted">
                No bookings have been recorded yet.
              </p>
            )}
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Finance snapshot</h2>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  Payment settlement and payout activity.
                </p>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                <Link
                  href="/finance/payments"
                  className="text-sm font-medium text-ink underline underline-offset-4"
                >
                  Payments
                </Link>
                <Link
                  href="/finance/ledger"
                  className="text-sm font-medium text-ink underline underline-offset-4"
                >
                  Ledger
                </Link>
              </div>
            </div>

            <div className="mt-5 grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold">Payments</h3>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  {number(payments.total)} total
                </p>
                <dl className="mt-3 space-y-2">
                  <SummaryRow
                    label="Settled"
                    value={paymentGroups.settled}
                  />
                  <SummaryRow
                    label="In flight"
                    value={paymentGroups.inFlight}
                  />
                  <SummaryRow
                    label="Failed or cancelled"
                    value={paymentGroups.failedOrCancelled}
                  />
                </dl>
              </div>

              <div>
                <h3 className="text-sm font-semibold">Payouts</h3>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  {number(payouts.total)} total
                </p>
                <dl className="mt-3 space-y-2">
                  {payoutRows.map((row) => (
                    <SummaryRow
                      key={row.status}
                      label={row.label}
                      value={row.count}
                    />
                  ))}
                </dl>
                <p className="mt-4 border-t border-line-soft pt-3 text-[13px] leading-[18px] text-ink-muted">
                  Accounts: {number(payoutAccounts.total)} total ·{' '}
                  {number(payoutAccounts.active)} active ·{' '}
                  {number(payoutAccounts.restricted)} restricted
                </p>
              </div>
            </div>
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">
              Moderation and delivery
            </h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Review moderation and notification delivery state.
            </p>

            <div className="mt-5 grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold">Reviews</h3>
                <dl className="mt-3 space-y-2">
                  <SummaryRow label="Total" value={reviews.total} />
                  <SummaryRow
                    label="Pending reports"
                    value={reviews.pendingReports}
                  />
                  <SummaryRow label="Flagged" value={reviews.flagged} />
                  <SummaryRow label="Hidden" value={reviews.hidden} />
                </dl>
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
                  <Link
                    href="/reviews"
                    className="text-sm font-medium text-ink underline underline-offset-4"
                  >
                    Open reviews
                  </Link>
                  <Link
                    href="/reviews/reports"
                    className="text-sm font-medium text-ink underline underline-offset-4"
                  >
                    Open reports
                  </Link>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold">
                  Notification delivery
                </h3>
                <dl className="mt-3 space-y-2">
                  <SummaryRow
                    label="Pending"
                    value={notificationCounts.pending}
                  />
                  <SummaryRow
                    label="Processing"
                    value={notificationCounts.processing}
                  />
                  <SummaryRow
                    label="Failed"
                    value={notificationCounts.failed}
                  />
                </dl>
                {hasPermission(admin, 'notifications.read') ? (
                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
                    <Link
                      href="/communications/notifications"
                      className="text-sm font-medium text-ink underline underline-offset-4"
                    >
                      Open outbox
                    </Link>
                    <Link
                      href="/communications/notifications?status=failed"
                      className="text-sm font-medium text-ink underline underline-offset-4"
                    >
                      Failed deliveries
                    </Link>
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Needs attention</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Open queues and failed work from the live summary.
            </p>

            {attentionItems.length === 0 ? (
              <InlineMessage tone="success" className="mt-4">
                Nothing needs attention right now.
              </InlineMessage>
            ) : (
              <ul className="mt-4 space-y-2">
                {attentionItems.map((item) => {
                  const content = (
                    <>
                      <span>{item.label}</span>
                      <span className="font-semibold tabular-nums">
                        {item.count}
                      </span>
                    </>
                  );
                  const className =
                    'flex items-center justify-between gap-3 rounded-xl border border-line-soft bg-surface-raised px-4 py-3 text-sm text-ink-soft';

                  return (
                    <li key={item.label}>
                      {item.href ? (
                        <Link
                          href={item.href}
                          className={`${className} transition-colors hover:border-line-strong hover:text-ink`}
                        >
                          {content}
                        </Link>
                      ) : (
                        <div className={className}>{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="admin-panel p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">Recent activity</h2>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  Latest audit events.
                </p>
              </div>
              <Link
                href="/recovery/audit"
                className="shrink-0 text-[13px] font-medium text-ink underline underline-offset-4"
              >
                View all
              </Link>
            </div>

            {notificationsStatus === 'loading' ? (
              <div role="status" aria-live="polite" className="mt-4">
                <p className="sr-only">Loading recent activity…</p>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="mt-3 h-4 w-5/6" />
                <Skeleton className="mt-3 h-4 w-2/3" />
              </div>
            ) : notificationsStatus === 'error' ? (
              <ErrorState
                className="mt-4"
                title="We could not load recent activity."
                description={notificationsError}
                onRetry={() => setReloadKey((key) => key + 1)}
              />
            ) : notifications.length === 0 ? (
              <p className="mt-4 text-sm leading-[22px] text-ink-muted">
                No activity recorded yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-line-soft">
                {notifications.map((event) => (
                  <li key={event.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <code className="break-words rounded-md bg-surface-muted px-1.5 py-0.5 text-[11px] leading-[16px] text-ink">
                        {event.action}
                      </code>
                      <span className="shrink-0 text-[11px] leading-[16px] text-ink-muted">
                        {formatRecoveryDateTime(event.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-[18px] text-ink-soft">
                      {event.actor && typeof event.actor === 'object'
                        ? userDisplayName(event.actor)
                        : event.actorRole || 'System'}{' '}
                      · {resourceTypeLabel(event.resourceType)}{' '}
                      {shortId(event.resourceId, 8)}
                    </p>
                    {event.reason ? (
                      <p className="mt-1 line-clamp-2 text-[13px] leading-[18px] text-ink-muted">
                        {event.reason}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </AdminShell>
  );
}
