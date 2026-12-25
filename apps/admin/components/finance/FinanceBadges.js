import Badge from '../ui/Badge';
import {
  ledgerTypeLabel,
  paymentStatusLabel,
  payoutAccountStatusLabel,
  payoutStatusLabel,
  refundStatusLabel,
} from '../../lib/finance';

const PAYMENT_TONES = {
  requires_payment: 'warning',
  requires_action: 'warning',
  processing: 'warning',
  requires_capture: 'warning',
  requires_reconciliation: 'warning',
  succeeded: 'positive',
  failed: 'danger',
  cancelled: 'neutral',
  partially_refunded: 'neutral',
  refunded: 'neutral',
};

const PAYOUT_TONES = {
  pending: 'warning',
  processing: 'warning',
  paid: 'positive',
  partially_reversed: 'warning',
  failed: 'danger',
};

const REFUND_TONES = {
  pending: 'warning',
  requires_reconciliation: 'warning',
  succeeded: 'positive',
  failed: 'danger',
};

const ACCOUNT_TONES = {
  pending: 'warning',
  onboarding: 'warning',
  active: 'positive',
  restricted: 'danger',
  disabled: 'neutral',
};

export function PaymentStatusBadge({ status }) {
  return (
    <Badge tone={PAYMENT_TONES[status] || 'neutral'}>
      {paymentStatusLabel(status)}
    </Badge>
  );
}

export function PayoutStatusBadge({ status }) {
  return (
    <Badge tone={PAYOUT_TONES[status] || 'neutral'}>
      {payoutStatusLabel(status)}
    </Badge>
  );
}

export function RefundStatusBadge({ status }) {
  return (
    <Badge tone={REFUND_TONES[status] || 'neutral'}>
      {refundStatusLabel(status)}
    </Badge>
  );
}

export function PayoutAccountStatusBadge({ status }) {
  return (
    <Badge tone={ACCOUNT_TONES[status] || 'neutral'}>
      {payoutAccountStatusLabel(status)}
    </Badge>
  );
}

export function LedgerTypeBadge({ type }) {
  return <Badge>{ledgerTypeLabel(type)}</Badge>;
}
