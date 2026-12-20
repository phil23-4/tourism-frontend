import { bookingStatusLabel, paymentStatusLabel } from '../../lib/bookings';

const BASE =
  'inline-flex items-center rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.08em]';

const BOOKING_TONES = {
  pending: 'bg-[#fdf3e7] text-[#8a4b12]',
  confirmed: 'bg-accent-soft text-accent-dark',
  completed: 'bg-[#f3f1eb] text-ink',
  cancelled: 'bg-[#fdf0ed] text-[#8f2d1e]',
  'no-show': 'bg-[#fdf0ed] text-[#8f2d1e]',
};

const PAYMENT_TONES = {
  unpaid: 'bg-[#f3f1eb] text-ink-muted',
  requires_payment: 'bg-[#fdf3e7] text-[#8a4b12]',
  requires_action: 'bg-[#fdf3e7] text-[#8a4b12]',
  processing: 'bg-[#fdf3e7] text-[#8a4b12]',
  deposit_paid: 'bg-[#fdf3e7] text-[#8a4b12]',
  paid: 'bg-accent-soft text-accent-dark',
  failed: 'bg-[#fdf0ed] text-[#8f2d1e]',
  refunded: 'bg-[#f3f1eb] text-ink',
  partially_refunded: 'bg-[#f3f1eb] text-ink',
};

function Badge({ label, tone, className = '' }) {
  return (
    <span className={`${BASE} ${tone || 'bg-[#f3f1eb] text-ink-muted'} ${className}`}>
      {label}
    </span>
  );
}

export default function BookingStatusBadge({ status, className = '' }) {
  return (
    <Badge
      label={bookingStatusLabel(status)}
      tone={BOOKING_TONES[status]}
      className={className}
    />
  );
}

export function BookingPaymentBadge({ status, className = '' }) {
  return (
    <Badge
      label={paymentStatusLabel(status)}
      tone={PAYMENT_TONES[status]}
      className={className}
    />
  );
}
