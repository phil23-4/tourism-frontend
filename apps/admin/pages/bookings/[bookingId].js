import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../components/AdminShell';
import RecordAuditTimeline from '../../components/audit/RecordAuditTimeline';
import BookingActions from '../../components/bookings/BookingActions';
import BookingStatusBadge, {
  BookingPaymentBadge,
  BookingRefundBadge,
} from '../../components/bookings/BookingStatusBadge';
import HoldCountdown from '../../components/bookings/HoldCountdown';
import {
  ErrorState,
  InlineMessage,
  Money,
  Skeleton,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import { hasPermission } from '../../lib/permissions';
import {
  bookingActionSuccessMessage,
  bookingTravellerEmail,
  bookingTravellerName,
  formatBookingDate,
  formatBookingDateTime,
  getBookingReference,
  getBookingTour,
  getBookingUser,
  paymentStatusLabel,
  refundStatusLabel,
} from '../../lib/bookings';

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL || 'https://visit-zimbabwe.com';

function DetailItem({ label, children }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm leading-[22px] text-ink">
        {children}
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
      bookingId: String(context.params.bookingId),
    },
  };
}

export default function BookingDetailPage({ admin, bookingId }) {
  const router = useRouter();
  const [booking, setBooking] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/bookings/${encodeURIComponent(bookingId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.booking) {
          throw new Error('The API returned an unexpected booking response.');
        }

        setBooking(payload.booking);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load that booking. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [bookingId, reloadKey, router]);

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Booking details"
        description="Operational detail and actions for this booking."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading booking…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="mt-4 h-8 w-64 max-w-full" />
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

  if (status === 'error' || !booking) {
    return (
      <AdminShell
        admin={admin}
        title="Booking details"
        description="Operational detail and actions for this booking."
      >
        <ErrorState
          title="We could not load that booking."
          description={
            error || 'The booking may have been removed. Return to the queue to try again.'
          }
          onRetry={() => setReloadKey((key) => key + 1)}
        >
          <Link
            href="/bookings"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to bookings
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const tour = getBookingTour(booking);
  const user = getBookingUser(booking);
  const reference = getBookingReference(booking);
  const traveller = bookingTravellerName(user);
  const travellerEmail = bookingTravellerEmail(user);
  const currency = booking.currency || 'USD';
  const policy = booking.cancellationPolicy || {};
  const referenceId = (value) =>
    value && typeof value === 'object'
      ? value.id || value._id || ''
      : value || '';
  const promoCodeId = referenceId(booking.promoCode);
  const promoRedemptionId = referenceId(booking.promoRedemption);
  const depositScheduleId = referenceId(booking.depositSchedule);
  const policyHours = Number(policy.freeCancellationHours);
  const policyPercentage = Number(policy.refundPercentage);
  const policyText =
    Number.isFinite(policyHours) && Number.isFinite(policyPercentage)
      ? `${policyHours} ${
          policyHours === 1 ? 'hour' : 'hours'
        } before departure · ${policyPercentage}% refund`
      : 'Not recorded';

  const handleUpdated = (updatedBooking, action) => {
    setBooking(updatedBooking);
    setError('');
    setNotice(bookingActionSuccessMessage(action));
  };

  return (
    <AdminShell
      admin={admin}
      title="Booking details"
      description="Operational detail and actions for this booking."
    >
      <Link
        href="/bookings"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to bookings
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
                <p className="admin-eyebrow">
                  Booking {reference || 'reference pending'}
                </p>
                <h2 className="mt-2 text-xl sm:text-2xl">
                  {tour?.name || 'Tour booking'}
                </h2>
                <p className="mt-2 text-sm leading-[22px] text-ink-soft">
                  {traveller || 'Traveller unavailable'}
                  {travellerEmail && travellerEmail !== traveller
                    ? ` · ${travellerEmail}`
                    : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <BookingStatusBadge status={booking.status} />
                <BookingPaymentBadge status={booking.paymentStatus} />
                {booking.refundStatus &&
                booking.refundStatus !== 'none' ? (
                  <BookingRefundBadge status={booking.refundStatus} />
                ) : null}
              </div>
            </div>

            <div className="mt-4">
              <HoldCountdown booking={booking} />
            </div>

            <dl className="mt-6 grid gap-5 border-t border-line-soft pt-6 sm:grid-cols-2 lg:grid-cols-3">
              <DetailItem label="Reference">
                <span className="break-all">{booking.id}</span>
              </DetailItem>
              <DetailItem label="Departure">
                {formatBookingDate(booking.departureDate) || 'Date not set'}
              </DetailItem>
              <DetailItem label="Travellers">
                {booking.partySize}{' '}
                {Number(booking.partySize) === 1 ? 'person' : 'people'}
              </DetailItem>
              <DetailItem label="Tour">
                {tour?.name || 'Tour unavailable'}
              </DetailItem>
              {booking.holdExpiresAt && booking.status === 'pending' ? (
                <DetailItem label="Hold expires">
                  {formatBookingDateTime(booking.holdExpiresAt)}
                </DetailItem>
              ) : null}
            </dl>

            {tour?.slug ? (
              <p className="mt-6">
                <a
                  href={`${WEB_URL}/tours/${encodeURIComponent(tour.slug)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-ink underline underline-offset-4"
                >
                  View public tour page
                </a>
              </p>
            ) : null}
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Payment and cancellation</h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <DetailItem label="Payment status">
                {paymentStatusLabel(booking.paymentStatus)}
              </DetailItem>
              <DetailItem label="Refund status">
                {refundStatusLabel(booking.refundStatus || 'none')}
              </DetailItem>
              <DetailItem label="Price per person">
                <Money
                  amount={booking.unitPriceMinor}
                  currency={currency}
                  minor
                />
              </DetailItem>
              <DetailItem label="Total">
                <Money
                  amount={booking.totalPriceMinor}
                  currency={currency}
                  minor
                />
              </DetailItem>
              {booking.subtotalMinor != null ? (
                <DetailItem label="Subtotal">
                  <Money
                    amount={booking.subtotalMinor}
                    currency={currency}
                    minor
                  />
                </DetailItem>
              ) : null}
              {booking.promoDiscountMinor != null ? (
                <DetailItem label="Promotion discount">
                  <Money
                    amount={booking.promoDiscountMinor}
                    currency={currency}
                    minor
                  />
                </DetailItem>
              ) : null}
              {booking.giftCardCreditMinor != null ? (
                <DetailItem label="Gift-card credit">
                  <Money
                    amount={booking.giftCardCreditMinor}
                    currency={currency}
                    minor
                  />
                </DetailItem>
              ) : null}
              {booking.amountDueMinor != null ? (
                <DetailItem label="Amount due">
                  <Money
                    amount={booking.amountDueMinor}
                    currency={currency}
                    minor
                  />
                </DetailItem>
              ) : null}
              {booking.paidAmountMinor != null ? (
                <DetailItem label="Paid amount">
                  <Money
                    amount={booking.paidAmountMinor}
                    currency={currency}
                    minor
                  />
                </DetailItem>
              ) : null}
              {booking.fullyPaidAt ? (
                <DetailItem label="Fully paid">
                  {formatBookingDateTime(booking.fullyPaidAt)}
                </DetailItem>
              ) : null}
              {promoCodeId || promoRedemptionId ? (
                <DetailItem label="Promotion">
                  <span className="break-all">
                    {[promoCodeId, promoRedemptionId]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </DetailItem>
              ) : null}
              {depositScheduleId ? (
                <DetailItem label="Deposit schedule">
                  <span className="break-all">{depositScheduleId}</span>
                </DetailItem>
              ) : null}
              {Number(booking.refundAmountMinor) > 0 ? (
                <DetailItem label="Refund amount">
                  <Money
                    amount={booking.refundAmountMinor}
                    currency={currency}
                    minor
                  />
                </DetailItem>
              ) : null}
              {Number(booking.refundAllocatedMinor) > 0 ? (
                <DetailItem label="Refund allocated">
                  <Money
                    amount={booking.refundAllocatedMinor}
                    currency={currency}
                    minor
                  />
                </DetailItem>
              ) : null}
              {Number(booking.disputeHoldMinor) > 0 ? (
                <DetailItem label="Dispute hold">
                  <Money
                    amount={booking.disputeHoldMinor}
                    currency={currency}
                    minor
                  />
                </DetailItem>
              ) : null}
              {Number(booking.giftCardRefundDueMinor) > 0 ? (
                <DetailItem label="Gift-card refund due">
                  <Money
                    amount={booking.giftCardRefundDueMinor}
                    currency={currency}
                    minor
                  />
                </DetailItem>
              ) : null}
              {Number(booking.giftCardRefundedMinor) > 0 ? (
                <DetailItem label="Gift-card value restored">
                  <Money
                    amount={booking.giftCardRefundedMinor}
                    currency={currency}
                    minor
                  />
                </DetailItem>
              ) : null}
              <DetailItem label="Cancellation policy">
                {policyText}
              </DetailItem>
              {booking.paidAt ? (
                <DetailItem label="Paid">
                  {formatBookingDateTime(booking.paidAt)}
                </DetailItem>
              ) : null}
              {booking.refundedAt ? (
                <DetailItem label="Refunded">
                  {formatBookingDateTime(booking.refundedAt)}
                </DetailItem>
              ) : null}
            </dl>
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Notes and history</h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <DetailItem label="Traveller notes">
                  {booking.notes || 'No notes from the traveller.'}
                </DetailItem>
              </div>
              {booking.cancellationReason ? (
                <div className="sm:col-span-2">
                  <DetailItem label="Cancellation reason">
                    {booking.cancellationReason}
                  </DetailItem>
                </div>
              ) : null}
              {booking.confirmedAt ? (
                <DetailItem label="Confirmed">
                  {formatBookingDateTime(booking.confirmedAt)}
                </DetailItem>
              ) : null}
              {booking.completedAt ? (
                <DetailItem label="Completed">
                  {formatBookingDateTime(booking.completedAt)}
                </DetailItem>
              ) : null}
              {booking.cancelledAt ? (
                <DetailItem label="Cancelled">
                  {formatBookingDateTime(booking.cancelledAt)}
                </DetailItem>
              ) : null}
              {!booking.confirmedAt &&
              !booking.completedAt &&
              !booking.cancelledAt ? (
                <div className="text-sm text-ink-muted sm:col-span-2">
                  No booking transitions have been recorded yet.
                </div>
              ) : null}
            </dl>
          </section>
        </div>

        <aside className="order-first space-y-4 xl:order-2">
          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Actions</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Booking changes are recorded in the audit trail.
            </p>
            <div className="mt-4">
              <BookingActions
                booking={booking}
                onUpdated={handleUpdated}
                stacked
                size="md"
                emptyText="No actions are available for this booking."
              />
            </div>
            {hasPermission(admin, 'invoices.manage') ? (
              <p className="mt-4 border-t border-line-soft pt-4">
                <Link
                  href={`/finance/invoices?booking=${encodeURIComponent(
                    booking.id
                  )}#issue-invoice`}
                  className="text-sm font-medium text-ink underline underline-offset-4"
                >
                  Issue invoice
                </Link>
              </p>
            ) : null}
          </section>
        </aside>
      </div>

      <div className="mt-6">
        <RecordAuditTimeline
          resourceType="booking"
          resourceId={booking.id}
        />
      </div>
    </AdminShell>
  );
}
