import Link from 'next/link';
import { Button, DataTable, EmptyState, Money } from '../ui';
import InvoiceStatusBadge from './InvoiceStatusBadge';
import {
  bookingStatusLabel,
  paymentStatusLabel,
} from '../../lib/bookings';
import {
  formatInvoiceDate,
  invoiceUserLabel,
} from '../../lib/invoices';

const BOOKING_LINK =
  'font-mono text-[12px] font-medium text-ink underline underline-offset-4 break-all';
const USER_LINK =
  'text-[13px] font-medium text-ink underline underline-offset-4';

function BookingCell({ invoice }) {
  const booking = invoice.booking || {};
  const bookingId = booking.id;

  if (!bookingId) return <span className="text-ink-muted">—</span>;

  return (
    <div className="min-w-[190px] max-w-[240px]">
      <Link href={`/bookings/${encodeURIComponent(bookingId)}`} className={BOOKING_LINK}>
        {bookingId}
      </Link>
      {booking.status ? (
        <p className="mt-1 text-[12px] leading-[18px] text-ink-soft">
          {bookingStatusLabel(booking.status)}
        </p>
      ) : null}
      {booking.paymentStatus ? (
        <p className="mt-0.5 text-[12px] leading-[18px] text-ink-muted">
          {paymentStatusLabel(booking.paymentStatus)}
        </p>
      ) : null}
    </div>
  );
}

function UserCell({ invoice }) {
  const user = invoice.user || {};
  const label = invoiceUserLabel(invoice);

  if (!label) return <span className="text-ink-muted">—</span>;

  return (
    <div className="min-w-[150px] max-w-[230px]">
      {user.id ? (
        <Link href={`/people/${encodeURIComponent(user.id)}`} className={USER_LINK}>
          {label}
        </Link>
      ) : (
        <p className="text-[13px] text-ink-soft">{label}</p>
      )}
      {user.username && user.email ? (
        <p className="mt-0.5 break-words text-[12px] leading-[18px] text-ink-muted">
          {user.email}
        </p>
      ) : null}
    </div>
  );
}

function MoneyCell({ amount, currency }) {
  return (
    <span className="whitespace-nowrap font-semibold text-ink">
      <Money amount={amount} currency={currency} minor />
    </span>
  );
}

export default function InvoiceList({
  invoices = [],
  loading = false,
  error = '',
  filtered = false,
  onRetry,
  onClearFilters,
}) {
  const columns = [
    {
      key: 'invoice',
      header: 'Invoice',
      cellClassName: 'align-top',
      render: (invoice) => (
        <div className="min-w-[170px] max-w-[240px]">
          <Link
            href={`/finance/invoices/${encodeURIComponent(invoice.id)}`}
            className="font-mono text-sm font-semibold text-ink underline underline-offset-4"
          >
            {invoice.invoiceNumber || invoice.id}
          </Link>
          <p className="mt-1 break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {invoice.id}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (invoice) => (
        <div className="min-w-[120px]">
          <InvoiceStatusBadge status={invoice.status} />
          {invoice.status === 'void' && invoice.voidedAt ? (
            <p className="mt-1.5 text-[12px] leading-[18px] text-ink-muted">
              Voided {formatInvoiceDate(invoice.voidedAt)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'booking',
      header: 'Booking',
      cellClassName: 'align-top',
      render: (invoice) => <BookingCell invoice={invoice} />,
    },
    {
      key: 'user',
      header: 'User',
      cellClassName: 'align-top',
      render: (invoice) => <UserCell invoice={invoice} />,
    },
    {
      key: 'currency',
      header: 'Currency',
      cellClassName: 'align-top',
      render: (invoice) => (
        <span className="text-[13px] text-ink-soft">{invoice.currency}</span>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      cellClassName: 'align-top whitespace-nowrap',
      render: (invoice) => (
        <MoneyCell amount={invoice.totalMinor} currency={invoice.currency} />
      ),
    },
    {
      key: 'paid',
      header: 'Paid',
      align: 'right',
      cellClassName: 'align-top whitespace-nowrap',
      render: (invoice) => (
        <Money amount={invoice.amountPaidMinor} currency={invoice.currency} minor />
      ),
    },
    {
      key: 'credited',
      header: 'Credited',
      align: 'right',
      cellClassName: 'align-top whitespace-nowrap',
      render: (invoice) => (
        <Money amount={invoice.creditedMinor} currency={invoice.currency} minor />
      ),
    },
    {
      key: 'balance',
      header: 'Balance',
      align: 'right',
      cellClassName: 'align-top whitespace-nowrap',
      render: (invoice) => (
        <MoneyCell amount={invoice.balanceMinor} currency={invoice.currency} />
      ),
    },
    {
      key: 'issued',
      header: 'Issued',
      cellClassName: 'align-top',
      render: (invoice) => (
        <span className="block min-w-[130px] text-[13px] leading-[18px] text-ink-soft">
          {formatInvoiceDate(invoice.issuedAt) || '—'}
        </span>
      ),
    },
    {
      key: 'due',
      header: 'Due',
      cellClassName: 'align-top',
      render: (invoice) => (
        <span className="block min-w-[130px] text-[13px] leading-[18px] text-ink-soft">
          {formatInvoiceDate(invoice.dueAt) || '—'}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      caption="Invoices"
      columns={columns}
      rows={invoices}
      rowKey={(invoice) => invoice.id || invoice.invoiceNumber}
      loading={loading}
      loadingLabel="Loading invoices…"
      error={error}
      errorTitle="We could not load invoices."
      onRetry={onRetry}
      empty={
        <EmptyState
          variant="inline"
          title={
            filtered
              ? 'No invoices match these filters.'
              : 'No invoices yet.'
          }
          description={
            filtered
              ? 'Try another status, currency, booking or user.'
              : 'Issue an invoice from a booking to see it here.'
          }
          action={
            filtered && onClearFilters ? (
              <Button variant="secondary" size="sm" onClick={onClearFilters}>
                Clear filters
              </Button>
            ) : null
          }
        />
      }
      minWidthClass="min-w-[1400px]"
    />
  );
}
