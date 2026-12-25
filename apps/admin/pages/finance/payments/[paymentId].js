import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import RecordAuditTimeline from '../../../components/audit/RecordAuditTimeline';
import PaymentActions from '../../../components/finance/PaymentActions';
import RefundPanel from '../../../components/finance/RefundPanel';
import { PaymentStatusBadge } from '../../../components/finance/FinanceBadges';
import {
  ErrorState,
  InlineMessage,
  Money,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  formatFinanceDateTime,
  getPaymentReference,
  paymentMethodLabel,
  paymentPurposeLabel,
  paymentProviderLabel,
  refundableMinor,
} from '../../../lib/finance';
import {
  bookingStatusLabel,
  formatBookingDate,
  getBookingReference,
} from '../../../lib/bookings';
import { userDisplayName } from '../../../lib/users';

function DetailItem({ label, children }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm leading-[22px] text-ink">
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
      paymentId: String(context.params.paymentId),
    },
  };
}

export default function PaymentDetailPage({ admin, paymentId }) {
  const router = useRouter();
  const [payment, setPayment] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState('loading');
  const [paymentError, setPaymentError] = useState('');
  const [paymentReloadKey, setPaymentReloadKey] = useState(0);
  const [refunds, setRefunds] = useState([]);
  const [refundsStatus, setRefundsStatus] = useState('loading');
  const [refundsError, setRefundsError] = useState('');
  const [refundsReloadKey, setRefundsReloadKey] = useState(0);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setPaymentStatus((current) =>
        current === 'ready' ? current : 'loading'
      );
      setPaymentError('');

      try {
        const payload = await adminRequest(
          `/api/admin/payments/${encodeURIComponent(paymentId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.payment) {
          throw new Error(
            'The API returned an unexpected payment response.'
          );
        }

        setPayment(payload.payment);
        setPaymentStatus('ready');
      } catch (error) {
        if (!active || error?.name === 'AbortError') return;

        if (error?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setPaymentError(
          error?.message ||
            'We could not load that payment. Please try again.'
        );
        setPaymentStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [paymentId, paymentReloadKey, router]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setRefundsStatus((current) =>
        current === 'ready' ? current : 'loading'
      );
      setRefundsError('');

      try {
        const payload = await adminRequest(
          `/api/admin/payments/${encodeURIComponent(
            paymentId
          )}/refunds?limit=100&sortBy=createdAt:desc`,
          { signal: controller.signal }
        );

        if (!active) return;

        setRefunds(Array.isArray(payload?.refunds) ? payload.refunds : []);
        setRefundsStatus('ready');
      } catch (error) {
        if (!active || error?.name === 'AbortError') return;

        if (error?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setRefundsError(
          error?.message ||
            'We could not load refunds for that payment. Please try again.'
        );
        setRefundsStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [paymentId, refundsReloadKey, router]);

  if (paymentStatus === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Payment details"
        description="Payment state, provider reconciliation and refunds."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading payment…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-36" />
            <Skeleton className="mt-4 h-8 w-80 max-w-full" />
            <Skeleton className="mt-6 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
        </div>
      </AdminShell>
    );
  }

  if (paymentStatus === 'error' || !payment) {
    return (
      <AdminShell
        admin={admin}
        title="Payment details"
        description="Payment state, provider reconciliation and refunds."
      >
        <ErrorState
          title="We could not load that payment."
          description={
            paymentError ||
            'The payment may have been removed. Return to the payment list to try again.'
          }
          onRetry={() => setPaymentReloadKey((key) => key + 1)}
        >
          <Link
            href="/finance/payments"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to payments
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const currency = payment.currency || 'USD';
  const booking = payment.booking;
  const traveller = payment.user;
  const remaining = refundableMinor(payment);
  const scheduleId =
    payment.schedule && typeof payment.schedule === 'object'
      ? payment.schedule.id || payment.schedule._id
      : payment.schedule;

  const handlePaymentUpdated = (updated) => {
    setPayment((current) => ({
      ...current,
      ...updated,
      booking:
        updated?.booking && typeof updated.booking === 'object'
          ? updated.booking
          : current?.booking,
      user:
        updated?.user && typeof updated.user === 'object'
          ? updated.user
          : current?.user,
    }));
  };

  const handleRefundsChanged = (message) => {
    setNotice(message);
    setPaymentReloadKey((key) => key + 1);
    setRefundsReloadKey((key) => key + 1);
  };

  return (
    <AdminShell
      admin={admin}
      title="Payment details"
      description="Payment state, provider reconciliation and refunds."
    >
      <Link
        href="/finance/payments"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to payments
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6 xl:order-1">
          <section className="admin-panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="admin-eyebrow">Payment</p>
                <h2 className="mt-2 break-all text-xl sm:text-2xl">
                  {payment.reference || getPaymentReference(payment)}
                </h2>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  {paymentProviderLabel(payment.provider)} ·{' '}
                  {paymentMethodLabel(payment.method)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PaymentStatusBadge status={payment.status} />
              </div>
            </div>

            <dl className="mt-6 grid gap-5 border-t border-line-soft pt-6 sm:grid-cols-2 lg:grid-cols-3">
              <DetailItem label="Amount">
                <Money
                  amount={payment.amountMinor}
                  currency={currency}
                  minor
                />
              </DetailItem>
              <DetailItem label="Received">
                <Money
                  amount={payment.receivedAmountMinor || 0}
                  currency={currency}
                  minor
                />
              </DetailItem>
              <DetailItem label="Captured">
                <Money
                  amount={payment.capturedAmountMinor || 0}
                  currency={currency}
                  minor
                />
              </DetailItem>
              <DetailItem label="Refunded">
                <Money
                  amount={payment.refundedAmountMinor || 0}
                  currency={currency}
                  minor
                />
              </DetailItem>
              <DetailItem label="Reserved for refunds">
                <Money
                  amount={payment.reservedRefundMinor || 0}
                  currency={currency}
                  minor
                />
              </DetailItem>
              <DetailItem label="Remaining refundable">
                {['succeeded', 'partially_refunded', 'refunded'].includes(
                  payment.status
                ) ? (
                  <Money amount={remaining} currency={currency} minor />
                ) : (
                  '—'
                )}
              </DetailItem>
              <DetailItem label="Capture method">
                {payment.captureMethod || '—'}
              </DetailItem>
              <DetailItem label="Purpose">
                {paymentPurposeLabel(payment.purpose)}
              </DetailItem>
              <DetailItem label="Deposit schedule">
                {scheduleId ? (
                  <span className="break-all">{scheduleId}</span>
                ) : (
                  '—'
                )}
              </DetailItem>
            </dl>
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Provider and timeline</h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <DetailItem label="Payment ID">
                <span className="break-all">{payment.id}</span>
              </DetailItem>
              <DetailItem label="Provider payment ID">
                <span className="break-all">
                  {payment.providerPaymentId}
                </span>
              </DetailItem>
              <DetailItem label="Provider status">
                {payment.providerStatus}
              </DetailItem>
              <DetailItem label="Provider reference">
                <span className="break-all">
                  {payment.providerReference}
                </span>
              </DetailItem>
              <DetailItem label="Paid">
                {formatFinanceDateTime(payment.paidAt)}
              </DetailItem>
              <DetailItem label="Last synced">
                {formatFinanceDateTime(payment.lastSyncedAt)}
              </DetailItem>
              <DetailItem label="Failed">
                {formatFinanceDateTime(payment.failedAt)}
              </DetailItem>
              <DetailItem label="Cancelled">
                {formatFinanceDateTime(payment.cancelledAt)}
              </DetailItem>
              <DetailItem label="Refunded at">
                {formatFinanceDateTime(payment.refundedAt)}
              </DetailItem>
              {payment.failureCode || payment.failureMessage ? (
                <div className="sm:col-span-2 lg:col-span-3">
                  <DetailItem label="Failure">
                    {[payment.failureCode, payment.failureMessage]
                      .filter(Boolean)
                      .join(' · ')}
                  </DetailItem>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Booking and traveller</h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <DetailItem label="Traveller">
                {traveller && typeof traveller === 'object' ? (
                  <Link
                    href={`/people/${encodeURIComponent(traveller.id)}`}
                    className="font-medium text-ink underline underline-offset-4"
                  >
                    {userDisplayName(traveller)}
                  </Link>
                ) : (
                  'Traveller unavailable'
                )}
                {traveller?.email ? (
                  <span className="block text-[13px] leading-[18px] text-ink-muted">
                    {traveller.email}
                  </span>
                ) : null}
              </DetailItem>
              <DetailItem label="Booking">
                {booking && typeof booking === 'object' ? (
                  <>
                    <Link
                      href={`/bookings/${encodeURIComponent(booking.id)}`}
                      className="font-medium text-ink underline underline-offset-4"
                    >
                      {getBookingReference(booking) || 'Booking'}
                    </Link>
                    <span className="block text-[13px] leading-[18px] text-ink-muted">
                      {bookingStatusLabel(booking.status)} ·{' '}
                      {formatBookingDate(booking.departureDate) || 'date not set'}
                    </span>
                  </>
                ) : (
                  'Booking unavailable'
                )}
              </DetailItem>
            </dl>
          </section>

          {refundsStatus === 'loading' ? (
            <section className="admin-panel p-5 sm:p-6">
              <div role="status" aria-live="polite">
                <p className="sr-only">Loading refunds…</p>
                <Skeleton className="h-4 w-40" />
                <Skeleton className="mt-4 h-16 w-full" />
              </div>
            </section>
          ) : refundsStatus === 'error' ? (
            <ErrorState
              title="We could not load refunds."
              description={refundsError}
              onRetry={() => setRefundsReloadKey((key) => key + 1)}
            />
          ) : (
            <RefundPanel
              payment={payment}
              refunds={refunds}
              onChanged={handleRefundsChanged}
            />
          )}
        </div>

        <aside className="order-first space-y-4 xl:order-2">
          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Payment actions</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Actions are recorded in the audit trail. Successful payments can
              be refunded rather than cancelled.
            </p>
            <div className="mt-4">
              <PaymentActions
                payment={payment}
                onUpdated={handlePaymentUpdated}
                onNotice={setNotice}
                emptyText="No payment actions are available in this state."
              />
            </div>
          </section>
        </aside>
      </div>

      <div className="mt-6">
        <RecordAuditTimeline
          resourceType="payment"
          resourceId={payment.id}
        />
      </div>
    </AdminShell>
  );
}
