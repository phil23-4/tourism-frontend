import Link from 'next/link';
import BookingStatusBadge, {
  BookingPaymentBadge,
} from './BookingStatusBadge';
import HoldCountdown from './HoldCountdown';
import {
  formatBookingDate,
  getBookingReference,
  getBookingTour,
} from '../../lib/bookings';
import { formatMinorAmount } from '../../lib/money';

function travelerName(user) {
  if (!user || typeof user !== 'object') return '';
  return user.username || user.email || user.id || '';
}

function travelerEmail(user) {
  if (!user || typeof user !== 'object') return '';
  return user.email || '';
}

export default function BookingCard({
  booking,
  showTraveler = false,
  children,
}) {
  const tour = getBookingTour(booking);
  const tourName = tour?.name || 'Tour booking';
  const departure = formatBookingDate(booking?.departureDate);
  const reference = getBookingReference(booking);
  const total = formatMinorAmount(
    booking?.totalPriceMinor,
    booking?.currency || 'USD'
  );
  const traveler = travelerName(booking?.user);
  const email = travelerEmail(booking?.user);

  return (
    <article className="rounded-3xl border border-[#ebe8e1] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">Booking {reference || 'reference pending'}</p>
          <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink">
            {tour?.slug ? (
              <Link
                href={`/tours/${tour.slug}`}
                className="underline-offset-4 hover:underline"
              >
                {tourName}
              </Link>
            ) : (
              tourName
            )}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BookingStatusBadge status={booking?.status} />
          <BookingPaymentBadge status={booking?.paymentStatus} />
        </div>
      </div>

      {showTraveler && traveler ? (
        <p className="mt-3 text-sm text-ink-soft">
          Traveller:{' '}
          <span className="font-medium text-ink">{traveler}</span>
          {email && email !== traveler ? (
            <span className="text-ink-muted"> ({email})</span>
          ) : null}
        </p>
      ) : null}

      <dl className="mt-5 grid gap-4 border-t border-[#f0ede7] pt-5 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-ink-muted">Departure</dt>
          <dd className="mt-1 font-medium text-ink">{departure || 'Date not set'}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Travellers</dt>
          <dd className="mt-1 font-medium text-ink">
            {booking?.partySize || 0}{' '}
            {Number(booking?.partySize) === 1 ? 'person' : 'people'}
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">Total</dt>
          <dd className="mt-1 font-medium text-ink">{total || 'Price not configured'}</dd>
        </div>
      </dl>

      <div className="mt-4">
        <HoldCountdown booking={booking} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link
          href={`/account/bookings/${booking?.id}`}
          className="btn-outline btn-sm"
        >
          View booking
        </Link>
        {children}
      </div>
    </article>
  );
}
