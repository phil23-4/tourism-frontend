import Link from 'next/link';
import { Money } from '../ui';
import BookingStatusBadge, {
  BookingPaymentBadge,
} from '../bookings/BookingStatusBadge';
import {
  depositScheduleBookingId,
  formatDepositScheduleDateTime,
} from '../../lib/deposit-schedules';

export default function DepositScheduleBookingCard({ schedule }) {
  const booking =
    schedule?.booking && typeof schedule.booking === 'object'
      ? schedule.booking
      : null;
  const bookingId = depositScheduleBookingId(schedule);
  const currency = schedule?.currency || 'USD';
  const hasBookingTotal =
    booking &&
    booking.totalPriceMinor !== undefined &&
    booking.totalPriceMinor !== null;

  return (
    <section className="admin-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="admin-eyebrow">Booking</p>
          <h2 className="mt-1 text-lg font-semibold">Booking summary</h2>
        </div>
        {bookingId ? (
          <Link
            href={`/bookings/${encodeURIComponent(bookingId)}`}
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Open booking
          </Link>
        ) : null}
      </div>

      {bookingId ? (
        <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
              Booking ID
            </dt>
            <dd className="mt-1.5 text-sm leading-[22px] text-ink">
              <Link
                href={`/bookings/${encodeURIComponent(bookingId)}`}
                className="break-all font-mono text-[13px] underline underline-offset-4"
              >
                {bookingId}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
              Booking status
            </dt>
            <dd className="mt-1.5 text-sm leading-[22px] text-ink">
              {booking?.status ? (
                <BookingStatusBadge status={booking.status} />
              ) : (
                '—'
              )}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
              Payment status
            </dt>
            <dd className="mt-1.5 text-sm leading-[22px] text-ink">
              {booking?.paymentStatus ? (
                <BookingPaymentBadge status={booking.paymentStatus} />
              ) : (
                '—'
              )}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
              Booking total
            </dt>
            <dd className="mt-1.5 text-sm leading-[22px] text-ink">
              {hasBookingTotal ? (
                <Money
                  amount={booking.totalPriceMinor}
                  currency={booking.currency || currency}
                  minor
                  className="font-medium"
                />
              ) : (
                '—'
              )}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
              Departure
            </dt>
            <dd className="mt-1.5 text-sm leading-[22px] text-ink">
              {formatDepositScheduleDateTime(booking?.departureDate)}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="mt-3 text-sm leading-[22px] text-ink-muted">
          No booking is linked to this deposit schedule.
        </p>
      )}

      {bookingId && !booking ? (
        <p className="mt-4 text-[13px] leading-[18px] text-ink-muted">
          The API did not populate the booking for this response. Open the
          booking to see its status and payment details.
        </p>
      ) : null}
    </section>
  );
}
