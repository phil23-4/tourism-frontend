import Link from 'next/link';
import { DataTable, EmptyState, Money } from '../ui';
import GiftCardTransactionTypeBadge from './GiftCardTransactionTypeBadge';
import {
  formatGiftCardDateTime,
  giftCardReferenceId,
  giftCardUserLabel,
} from '../../lib/gift-cards';

function ActorCell({ actor }) {
  if (!actor) return <span className="text-ink-muted">—</span>;

  if (typeof actor === 'string') {
    return (
      <span className="break-all font-mono text-[12px] text-ink-soft">
        {actor}
      </span>
    );
  }

  const username =
    typeof actor.username === 'string' ? actor.username.trim() : '';
  const email = typeof actor.email === 'string' ? actor.email.trim() : '';

  return (
    <div className="min-w-[130px]">
      <p className="text-[13px] leading-[18px] text-ink">
        {username || email || giftCardUserLabel(actor)}
      </p>
      {username && email ? (
        <p className="mt-0.5 break-all text-[12px] leading-[16px] text-ink-muted">
          {email}
        </p>
      ) : null}
    </div>
  );
}

function BookingCell({ booking }) {
  const bookingId = giftCardReferenceId(booking);
  if (!bookingId) return <span className="text-ink-muted">—</span>;

  const details =
    typeof booking === 'object' && booking
      ? [booking.status, booking.paymentStatus, booking.currency]
          .filter(Boolean)
          .join(' · ')
      : '';

  return (
    <div className="min-w-[140px]">
      <Link
        href={`/bookings/${encodeURIComponent(bookingId)}`}
        className="break-all font-mono text-[12px] font-medium text-ink underline underline-offset-4"
      >
        {bookingId}
      </Link>
      {details ? (
        <p className="mt-0.5 text-[12px] leading-[16px] text-ink-muted">
          {details}
        </p>
      ) : null}
    </div>
  );
}

export default function GiftCardTransactionsTable({ transactions = [] }) {
  const rows = Array.isArray(transactions) ? transactions : [];

  const columns = [
    {
      key: 'type',
      header: 'Type',
      cellClassName: 'align-top',
      render: (transaction) => (
        <GiftCardTransactionTypeBadge type={transaction.type} />
      ),
    },
    {
      key: 'date',
      header: 'Date',
      cellClassName: 'align-top',
      render: (transaction) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatGiftCardDateTime(transaction.createdAt)}
        </span>
      ),
    },
    {
      key: 'amountMinor',
      header: 'Amount',
      align: 'right',
      cellClassName: 'align-top',
      render: (transaction) => (
        <Money
          amount={transaction.amountMinor}
          currency={transaction.currency || 'USD'}
          minor
          className="whitespace-nowrap font-medium text-ink"
        />
      ),
    },
    {
      key: 'balanceAfterMinor',
      header: 'Balance after',
      align: 'right',
      cellClassName: 'align-top',
      render: (transaction) => (
        <Money
          amount={transaction.balanceAfterMinor}
          currency={transaction.currency || 'USD'}
          minor
          className="whitespace-nowrap text-ink"
        />
      ),
    },
    {
      key: 'currency',
      header: 'Currency',
      cellClassName: 'align-top',
      render: (transaction) => transaction.currency || '—',
    },
    {
      key: 'actor',
      header: 'Actor',
      cellClassName: 'align-top',
      render: (transaction) => <ActorCell actor={transaction.actor} />,
    },
    {
      key: 'booking',
      header: 'Booking',
      cellClassName: 'align-top',
      render: (transaction) => <BookingCell booking={transaction.booking} />,
    },
  ];

  return (
    <DataTable
      caption="Gift card transactions, oldest first"
      columns={columns}
      rows={rows}
      rowKey={(transaction, index) =>
        transaction?.id || `gift-card-transaction-${index}`
      }
      empty={
        <EmptyState
          variant="inline"
          title="No transactions recorded."
          description="Issuing, redeeming, refunding or voiding this gift card will add a transaction here."
        />
      }
      minWidthClass="min-w-[980px]"
    />
  );
}
