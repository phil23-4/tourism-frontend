import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import {
  bookingPriceBreakdown,
  formatBookingDateTime,
} from '../../lib/bookings';

function PriceRow({ label, value, emphasis = false }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt
        className={
          emphasis ? 'font-medium text-ink' : 'text-ink-muted'
        }
      >
        {label}
      </dt>
      <dd
        className={`tabular-nums ${
          emphasis ? 'text-base font-semibold text-ink' : 'font-medium text-ink'
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

// Read-only snapshot of what the booking was priced at and what has been paid.
// Values come from the booking record only; no client-side arithmetic is sent
// anywhere and all payment changes continue to happen through the API.
export default function BookingPriceBreakdown({ booking }) {
  if (!booking) return null;

  const breakdown = bookingPriceBreakdown(booking);
  const currency = booking.currency || 'USD';
  const money = (value) =>
    value === null ? null : formatMinorAmount(value, currency) || '—';

  const subtotal = money(breakdown.subtotalMinor);
  const total = money(breakdown.totalMinor);
  const amountDue = money(breakdown.amountDueMinor);
  const paid = money(breakdown.paidAmountMinor);
  const pending = money(breakdown.pendingBalanceMinor);
  const hasAnyPrice = subtotal !== null || total !== null;

  if (!hasAnyPrice) return null;

  return (
    <section
      aria-labelledby="booking-price-breakdown-heading"
      className="mt-6 border-t border-[#f0ede7] pt-5"
    >
      <div>
        <h3
          id="booking-price-breakdown-heading"
          className="font-semibold text-ink"
        >
          Price breakdown
        </h3>
        <p className="mt-1 text-xs leading-5 text-ink-muted">
          Prices are shown in {currency} from your booking snapshot.
        </p>
      </div>

      <dl className="mt-4 space-y-2.5 text-sm">
        {subtotal !== null ? (
          <PriceRow label="Subtotal" value={subtotal} />
        ) : null}
        {breakdown.hasPromoDiscount ? (
          <PriceRow
            label="Promotion discount"
            value={`−${money(breakdown.promoDiscountMinor)}`}
          />
        ) : null}
        {total !== null ? (
          <PriceRow label="Total" value={total} emphasis />
        ) : null}
        {breakdown.hasGiftCardCredit ? (
          <PriceRow
            label="Gift card credit"
            value={`−${money(breakdown.giftCardCreditMinor)}`}
          />
        ) : null}
        {amountDue !== null ? (
          <PriceRow label="Amount due" value={amountDue} />
        ) : null}
        {paid !== null ? (
          <PriceRow label="Paid so far" value={paid} />
        ) : null}
        {pending !== null ? (
          <div className="mt-3 border-t border-[#f0ede7] pt-3">
            <PriceRow
              label="Pending balance"
              value={pending}
              emphasis
            />
          </div>
        ) : null}
      </dl>

      {breakdown.fullyPaidAt ? (
        <p className="mt-3 text-xs leading-5 text-ink-muted">
          Paid in full on{' '}
          {formatBookingDateTime(breakdown.fullyPaidAt) || 'a recorded date'}.
        </p>
      ) : breakdown.paidAt && breakdown.hasGiftCardCredit ? (
        <p className="mt-3 text-xs leading-5 text-ink-muted">
          Last payment recorded{' '}
          {formatBookingDateTime(breakdown.paidAt) || 'on a recorded date'}.
        </p>
      ) : null}
    </section>
  );
}
