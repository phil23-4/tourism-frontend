import Badge from '../ui/Badge';
import {
  bookingStatusLabel,
  paymentStatusLabel,
  refundStatusLabel,
} from '../../lib/bookings';

const BOOKING_TONES = {
  pending: 'warning',
  confirmed: 'positive',
  completed: 'neutral',
  cancelled: 'danger',
  'no-show': 'danger',
};

const PAYMENT_TONES = {
  unpaid: 'neutral',
  requires_payment: 'warning',
  deposit_paid: 'warning',
  paid: 'positive',
  failed: 'danger',
  refunded: 'neutral',
  partially_refunded: 'neutral',
};

const REFUND_TONES = {
  none: 'neutral',
  pending: 'warning',
  refunded: 'positive',
  failed: 'danger',
};

export default function BookingStatusBadge({ status }) {
  return (
    <Badge tone={BOOKING_TONES[status] || 'neutral'}>
      {bookingStatusLabel(status)}
    </Badge>
  );
}

export function BookingPaymentBadge({ status }) {
  return (
    <Badge tone={PAYMENT_TONES[status] || 'neutral'}>
      {paymentStatusLabel(status)}
    </Badge>
  );
}

export function BookingRefundBadge({ status }) {
  return (
    <Badge tone={REFUND_TONES[status] || 'neutral'}>
      {refundStatusLabel(status)}
    </Badge>
  );
}
