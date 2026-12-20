import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import BookingStatusBadge, {
  BookingPaymentBadge,
} from './BookingStatusBadge';
import CancelBookingButton from './CancelBookingButton';
import GiftCardRedemption from './GiftCardRedemption';
import HoldCountdown from './HoldCountdown';
import { clientRequest } from '../../lib/client-request';
import {
  sessionNoticeFromError,
  signInPath,
} from '../../lib/session-notice';
import {
  canCancelBooking,
  formatBookingDate,
  formatBookingDateTime,
  getBookingReference,
  getBookingTour,
} from '../../lib/bookings';
import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import { formatDate } from '../../utils/formatDate';

function nextSteps(booking) {
  if (booking.status === 'pending') {
    return 'Your places are held for a short time. Our team will email you to arrange payment and confirm your booking before the hold expires.';
  }

  if (booking.status === 'confirmed') {
    return 'Your booking is confirmed. Our team will email you with the remaining payment and departure details.';
  }

  if (booking.status === 'completed') {
    return 'This activity is complete. Once the activity end date has passed you can share a review on the tour page.';
  }

  if (booking.status === 'cancelled') {
    return 'This booking was cancelled. If you had arranged payment, our team will follow up about any refund.';
  }

  if (booking.status === 'no-show') {
    return 'This booking was marked as a no-show. Contact our team if you think that is wrong.';
  }

  return 'Contact our team if you have questions about this booking.';
}

export default function BookingDetail({ bookingId }) {
  const router = useRouter();
  const [booking, setBooking] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const created = router.query.created === '1';

  useEffect(() => {
    let active = true;

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await clientRequest(
          `/api/bookings/${encodeURIComponent(bookingId)}`
        );

        if (!active) return;
        setBooking(payload?.booking || null);
        setStatus('ready');
      } catch (requestError) {
        if (!active) return;

        if (requestError?.status === 401) {
          router.replace(
            signInPath(
              `/account/bookings/${bookingId}`,
              sessionNoticeFromError(requestError)
            )
          );
          return;
        }

        setError(requestError.message || 'We could not load that booking.');
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [bookingId, reloadKey, router]);

  if (status === 'loading') {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <p className="sr-only">Loading booking details…</p>
        <div className="rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8">
          <div className="h-3 w-28 animate-pulse rounded-full bg-[#eeeae2]" />
          <div className="mt-4 h-7 w-56 animate-pulse rounded-full bg-[#f3f1eb]" />
          <div className="mt-6 h-4 w-full animate-pulse rounded-full bg-[#f3f1eb]" />
          <div className="mt-3 h-4 w-2/3 animate-pulse rounded-full bg-[#f3f1eb]" />
        </div>
      </div>
    );
  }

  if (status === 'error' || !booking) {
    return (
      <div role="alert" className="rounded-2xl border border-[#f0d6d1] bg-[#fdf5f3] p-5">
        <p className="text-sm leading-6 text-ink-soft">
          {error || 'We could not find that booking.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/account/bookings" className="btn-dark btn-sm">
            All bookings
          </Link>
          <Link href="/tours" className="btn-outline btn-sm">
            Explore tours
          </Link>
        </div>
      </div>
    );
  }

  const tour = getBookingTour(booking);
  const reference = getBookingReference(booking);
  const departure = formatBookingDate(booking.departureDate);
  const currency = booking.currency || 'USD';
  const unitPrice = formatMinorAmount(booking.unitPriceMinor, currency);
  const total = formatMinorAmount(booking.totalPriceMinor, currency);
  const policy = booking.cancellationPolicy || {};
  const holdUntil = booking.holdExpiresAt
    ? formatBookingDateTime(booking.holdExpiresAt)
    : '';

  const giftCardCredit = Number(booking.giftCardCreditMinor);
  const amountDue = Number(booking.amountDueMinor);
  const hasGiftCardCredit =
    Number.isFinite(giftCardCredit) && giftCardCredit > 0;
  const hasAmountDue =
    booking.amountDueMinor !== null &&
    booking.amountDueMinor !== undefined &&
    Number.isFinite(amountDue) &&
    (hasGiftCardCredit || amountDue !== Number(booking.totalPriceMinor));

  const handleCanceled = (updated) => {
    setBooking(updated);
    setNotice('Your booking has been cancelled.');
  };

  const handleGiftCardRedeemed = (payload) => {
    const updated = payload?.booking;
    const applied = payload?.transaction?.amountMinor;
    const remaining = payload?.giftCard?.balanceMinor;
    const updatedCurrency = updated?.currency || currency;
    let message = 'Your gift card was applied to this booking.';

    if (applied != null) {
      message = `${formatMinorAmount(applied, updatedCurrency)} was applied to this booking with a gift card.`;
    }
    if (remaining != null) {
      message += ` The gift card has ${formatMinorAmount(remaining, updatedCurrency)} left.`;
    }
    if (updated && Number(updated.amountDueMinor) === 0) {
      message += ' Your booking is now paid in full.';
    }

    if (updated) setBooking(updated);
    setNotice(message);
    // Refetch the booking so the populated tour and booking data stay intact,
    // not just the pricing fields returned by the redemption.
    setReloadKey((key) => key + 1);
  };

  return (
    <div>
      {created ? (
        <p
          role="status"
          className="mb-5 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark"
        >
          Your booking request is in. We have emailed you a confirmation, and our
          team will follow up about payment.
        </p>
      ) : null}

      {notice ? (
        <p
          role="status"
          aria-live="polite"
          className="mb-5 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark"
        >
          {notice}
        </p>
      ) : null}

      <article className="rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="eyebrow">Booking {reference || 'reference pending'}</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink">
              {tour?.slug ? (
                <Link
                  href={`/tours/${tour.slug}`}
                  className="underline-offset-4 hover:underline"
                >
                  {tour.name}
                </Link>
              ) : (
                tour?.name || 'Tour booking'
              )}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <BookingStatusBadge status={booking.status} />
            <BookingPaymentBadge status={booking.paymentStatus} />
          </div>
        </div>

        <div className="mt-4">
          <HoldCountdown booking={booking} />
        </div>

        <dl className="mt-6 grid gap-5 border-t border-[#f0ede7] pt-6 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-ink-muted">Reference</dt>
            <dd className="mt-1 break-all font-mono text-xs text-ink">
              {booking.id}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Departure</dt>
            <dd className="mt-1 font-medium text-ink">
              {departure || 'Date not set'}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Travellers</dt>
            <dd className="mt-1 font-medium text-ink">
              {booking.partySize}{' '}
              {Number(booking.partySize) === 1 ? 'person' : 'people'}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Price per person</dt>
            <dd className="mt-1 font-medium text-ink">
              {unitPrice || 'Price not configured'}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Total</dt>
            <dd className="mt-1 font-medium text-ink">
              {total || 'Price not configured'}
            </dd>
          </div>
          {hasGiftCardCredit ? (
            <div>
              <dt className="text-ink-muted">Gift card credit</dt>
              <dd className="mt-1 font-medium text-ink">
                −{formatMinorAmount(giftCardCredit, currency)}
              </dd>
            </div>
          ) : null}
          {hasAmountDue ? (
            <div>
              <dt className="text-ink-muted">Amount due</dt>
              <dd className="mt-1 font-medium text-ink">
                {formatMinorAmount(amountDue, currency)}
              </dd>
            </div>
          ) : null}
          {holdUntil && booking.status === 'pending' ? (
            <div>
              <dt className="text-ink-muted">Hold expires</dt>
              <dd className="mt-1 font-medium text-ink">{holdUntil}</dd>
            </div>
          ) : null}
          {booking.completedAt ? (
            <div>
              <dt className="text-ink-muted">Completed</dt>
              <dd className="mt-1 font-medium text-ink">
                {formatDate(booking.completedAt)}
              </dd>
            </div>
          ) : null}
          {booking.cancelledAt ? (
            <div>
              <dt className="text-ink-muted">Cancelled</dt>
              <dd className="mt-1 font-medium text-ink">
                {formatDate(booking.cancelledAt)}
              </dd>
            </div>
          ) : null}
        </dl>

        {booking.notes ? (
          <div className="mt-6 border-t border-[#f0ede7] pt-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Your notes
            </p>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink-soft">
              {booking.notes}
            </p>
          </div>
        ) : null}

        {booking.cancellationReason ? (
          <div className="mt-6 border-t border-[#f0ede7] pt-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Cancellation reason
            </p>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              {booking.cancellationReason}
            </p>
          </div>
        ) : null}

        {policy.freeCancellationHours != null &&
        policy.refundPercentage != null ? (
          <div className="mt-6 rounded-2xl bg-[#f7f6f2] p-4 sm:p-5">
            <p className="text-sm font-semibold text-ink">Cancellation policy</p>
            <p className="mt-1 text-sm leading-6 text-ink-soft">
              Cancel at least {policy.freeCancellationHours} hours before
              departure to qualify for a {policy.refundPercentage}% refund.
              Later cancellations are not refundable under this policy.
            </p>
            <p className="mt-2 text-xs leading-5 text-ink-muted">
              No payment is collected online on this site yet. If you have paid
              our team directly, contact us about any refund.
            </p>
          </div>
        ) : null}
      </article>

      <GiftCardRedemption
        booking={booking}
        bookingId={bookingId}
        onRedeemed={handleGiftCardRedeemed}
      />

      <section className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8">
        <p className="eyebrow">Next steps</p>
        <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink">
          What happens now
        </h3>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-soft">
          {nextSteps(booking)}
        </p>
        {booking.status === 'completed' && tour?.slug ? (
          <Link
            href={`/tours/${tour.slug}#reviews`}
            className="btn-dark btn-sm mt-5"
          >
            Share a review
          </Link>
        ) : null}
        {booking.status === 'cancelled' || booking.status === 'no-show' ? (
          <Link href="/tours" className="btn-dark btn-sm mt-5">
            Find another tour
          </Link>
        ) : null}
      </section>

      <div className="mt-5 flex flex-wrap items-start gap-3">
        <Link href="/account/bookings" className="btn-outline btn-sm">
          All bookings
        </Link>
        {canCancelBooking(booking.status) ? (
          <CancelBookingButton booking={booking} onCanceled={handleCanceled} />
        ) : null}
      </div>

    </div>
  );
}
