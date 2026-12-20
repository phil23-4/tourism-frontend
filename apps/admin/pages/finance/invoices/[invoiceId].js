import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import InvoiceStatusBadge, {
  CreditNoteStatusBadge,
} from '../../../components/invoices/InvoiceStatusBadge';
import IssueCreditNoteForm from '../../../components/invoices/IssueCreditNoteForm';
import VoidInvoiceDialog from '../../../components/invoices/VoidInvoiceDialog';
import {
  Button,
  DataTable,
  EmptyState,
  ErrorState,
  InlineMessage,
  Money,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  bookingStatusLabel,
  formatBookingDate,
  paymentStatusLabel,
} from '../../../lib/bookings';
import {
  formatInvoiceDate,
  invoiceLineKindLabel,
  invoiceUserLabel,
  isInvoiceId,
  normalizeCreditNote,
  normalizeInvoice,
} from '../../../lib/invoices';

function DetailItem({ label, children }) {
  const empty =
    children === undefined || children === null || children === '';

  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 break-words text-sm leading-[22px] text-ink">
        {empty ? '—' : children}
      </dd>
    </div>
  );
}

function ReferenceId({ value }) {
  if (!value) return '—';

  return (
    <span className="break-all font-mono text-[12px] leading-[18px]">
      {value}
    </span>
  );
}

export async function getServerSideProps(context) {
  const invoiceId = String(context.params?.invoiceId || '');

  if (!isInvoiceId(invoiceId)) {
    return { notFound: true };
  }

  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  return {
    props: {
      ...guard.props,
      invoiceId,
    },
  };
}

export default function InvoiceDetailPage({ admin, invoiceId }) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'invoices.manage');
  const [invoice, setInvoice] = useState(null);
  const [creditNotes, setCreditNotes] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [voidOpen, setVoidOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/invoices/${encodeURIComponent(invoiceId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.invoice) {
          throw new Error('The API returned an unexpected invoice response.');
        }

        if (!Array.isArray(payload.creditNotes)) {
          throw new Error(
            'The API returned an unexpected invoice credit note response.'
          );
        }

        setInvoice(normalizeInvoice(payload.invoice));
        setCreditNotes(payload.creditNotes.map(normalizeCreditNote));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load that invoice. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [invoiceId, reloadKey, router]);

  const refreshDetail = () => setReloadKey((key) => key + 1);
  const handleUnauthorized = () => router.replace('/signin');

  const handleVoided = () => {
    setVoidOpen(false);
    setNotice('Invoice voided.');
    refreshDetail();
  };

  const handleIssued = (creditNote) => {
    setNotice(
      creditNote?.creditNoteNumber
        ? `Credit note ${creditNote.creditNoteNumber} issued.`
        : 'Credit note issued.'
    );
    refreshDetail();
  };

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Invoice details"
        description="Invoice totals, line items, credit notes and void controls for this invoice."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading invoice…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="mt-4 h-8 w-64 max-w-full" />
            <Skeleton className="mt-4 h-4 w-40" />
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

  if (status === 'error' || !invoice) {
    return (
      <AdminShell
        admin={admin}
        title="Invoice details"
        description="Invoice totals, line items, credit notes and void controls for this invoice."
      >
        <ErrorState
          title="We could not load that invoice."
          description={
            error ||
              'The invoice may have been removed. Return to the invoice list to try again.'
          }
          onRetry={refreshDetail}
        >
          <Link
            href="/finance/invoices"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to invoices
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const currency = invoice.currency || 'USD';
  const booking = invoice.booking || {};
  const user = invoice.user || {};
  const isVoid = invoice.status === 'void';
  const userLabel = invoiceUserLabel(invoice);
  const hasBillingName = Boolean(invoice.billingName);
  const hasBillingEmail = Boolean(invoice.billingEmail);
  const hasCreditNotes = creditNotes.length > 0;

  const lineColumns = [
    {
      key: 'description',
      header: 'Description',
      cellClassName: 'align-top',
      render: (line) => (
        <p className="min-w-[220px] max-w-[420px] break-words text-ink">
          {line.description || '—'}
        </p>
      ),
    },
    {
      key: 'kind',
      header: 'Kind',
      cellClassName: 'align-top',
      render: (line) => (
        <span className="whitespace-nowrap text-[13px] text-ink-soft">
          {invoiceLineKindLabel(line.kind)}
        </span>
      ),
    },
    {
      key: 'quantity',
      header: 'Qty',
      align: 'right',
      cellClassName: 'align-top tabular-nums',
      render: (line) => line.quantity,
    },
    {
      key: 'unit',
      header: 'Unit',
      align: 'right',
      cellClassName: 'align-top whitespace-nowrap',
      render: (line) => (
        <Money
          amount={line.unitAmountMinor}
          currency={currency}
          minor
        />
      ),
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      cellClassName: 'align-top whitespace-nowrap font-semibold text-ink',
      render: (line) => (
        <Money amount={line.totalMinor} currency={currency} minor />
      ),
    },
  ];

  const creditNoteColumns = [
    {
      key: 'number',
      header: 'Credit note',
      cellClassName: 'align-top',
      render: (note) => (
        <div className="min-w-[170px]">
          <p className="break-all font-mono text-sm font-semibold text-ink">
            {note.creditNoteNumber || note.id || '—'}
          </p>
          {note.creditNoteNumber && note.id ? (
            <p className="mt-1 break-all font-mono text-[11px] leading-[16px] text-ink-muted">
              {note.id}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      cellClassName: 'align-top whitespace-nowrap font-semibold text-ink',
      render: (note) => (
        <Money amount={note.amountMinor} currency={note.currency} minor />
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      cellClassName: 'align-top',
      render: (note) => (
        <p className="min-w-[180px] max-w-[360px] whitespace-pre-wrap break-words text-[13px] leading-[20px] text-ink-soft">
          {note.reason || '—'}
        </p>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (note) => <CreditNoteStatusBadge status={note.status} />,
    },
    {
      key: 'issued',
      header: 'Issued',
      cellClassName: 'align-top',
      render: (note) => (
        <span className="block min-w-[130px] text-[13px] leading-[18px] text-ink-soft">
          {formatInvoiceDate(note.issuedAt) || '—'}
        </span>
      ),
    },
    {
      key: 'voided',
      header: 'Voided',
      cellClassName: 'align-top',
      render: (note) => (
        <span className="block min-w-[130px] text-[13px] leading-[18px] text-ink-soft">
          {formatInvoiceDate(note.voidedAt) || '—'}
        </span>
      ),
    },
  ];

  const totalRows = [
    { label: 'Subtotal', amount: invoice.subtotalMinor },
    { label: 'Discount', amount: invoice.discountMinor },
    { label: 'Total', amount: invoice.totalMinor, strong: true },
    { label: 'Amount paid', amount: invoice.amountPaidMinor },
    { label: 'Credited', amount: invoice.creditedMinor },
    { label: 'Balance', amount: invoice.balanceMinor, strong: true },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Invoice details"
      description="Invoice totals, line items, credit notes and void controls for this invoice."
    >
      <Link
        href="/finance/invoices"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to invoices
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      {isVoid ? (
        <InlineMessage tone="warning" className="mt-4">
          This invoice is void. It cannot be credited or voided again.
        </InlineMessage>
      ) : null}

      <div className="mt-6 space-y-6">
        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="invoice-detail-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0">
              <p className="admin-eyebrow">Invoice</p>
              <h2
                id="invoice-detail-heading"
                className="mt-2 break-all font-mono text-xl font-semibold text-ink sm:text-2xl"
              >
                {invoice.invoiceNumber || invoice.id}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <InvoiceStatusBadge status={invoice.status} />
                <span className="text-[13px] text-ink-muted">{currency}</span>
              </div>
            </div>

            <dl className="flex flex-wrap gap-8">
              <div>
                <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                  Balance
                </dt>
                <dd className="mt-1.5">
                  <Money
                    amount={invoice.balanceMinor}
                    currency={currency}
                    minor
                    className="text-2xl font-semibold text-ink"
                  />
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                  Total
                </dt>
                <dd className="mt-1.5">
                  <Money
                    amount={invoice.totalMinor}
                    currency={currency}
                    minor
                    className="text-2xl font-semibold text-ink"
                  />
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <section
              className="admin-panel p-5 sm:p-6"
              aria-labelledby="invoice-overview-heading"
            >
              <h2
                id="invoice-overview-heading"
                className="text-lg font-semibold"
              >
                Invoice details
              </h2>

              <dl className="mt-5 grid gap-5 border-t border-line-soft pt-5 sm:grid-cols-2 lg:grid-cols-3">
                <DetailItem label="Invoice id">
                  <ReferenceId value={invoice.id} />
                </DetailItem>
                <DetailItem label="Booking">
                  {booking.id ? (
                    <>
                      <Link
                        href={`/bookings/${encodeURIComponent(booking.id)}`}
                        className="break-all font-mono text-[12px] font-medium text-ink underline underline-offset-4"
                      >
                        {booking.id}
                      </Link>
                      {booking.status ? (
                        <p className="mt-1 text-[13px] leading-[20px] text-ink-soft">
                          {bookingStatusLabel(booking.status)}
                          {booking.paymentStatus
                            ? ` · ${paymentStatusLabel(booking.paymentStatus)}`
                            : ''}
                        </p>
                      ) : null}
                      {booking.departureDate ? (
                        <p className="mt-1 text-[13px] leading-[20px] text-ink-muted">
                          Departure {formatBookingDate(booking.departureDate)}
                        </p>
                      ) : null}
                    </>
                  ) : (
                    '—'
                  )}
                </DetailItem>
                <DetailItem label="User">
                  {user.id ? (
                    <Link
                      href={`/people/${encodeURIComponent(user.id)}`}
                      className="text-sm font-medium text-ink underline underline-offset-4"
                    >
                      {userLabel || user.id}
                    </Link>
                  ) : (
                    userLabel || '—'
                  )}
                  {user.username && user.email ? (
                    <p className="mt-1 break-all text-[13px] leading-[20px] text-ink-muted">
                      {user.email}
                    </p>
                  ) : null}
                </DetailItem>
                <DetailItem label="Billing name">
                  {hasBillingName ? invoice.billingName : '—'}
                </DetailItem>
                <DetailItem label="Billing email">
                  {hasBillingEmail ? invoice.billingEmail : '—'}
                </DetailItem>
                <DetailItem label="Currency">{currency}</DetailItem>
                <DetailItem label="Issued">
                  {formatInvoiceDate(invoice.issuedAt) || '—'}
                </DetailItem>
                <DetailItem label="Due">
                  {formatInvoiceDate(invoice.dueAt) || '—'}
                </DetailItem>
                <DetailItem label="Paid">
                  {formatInvoiceDate(invoice.paidAt) || '—'}
                </DetailItem>
                <DetailItem label="Voided">
                  {formatInvoiceDate(invoice.voidedAt) || '—'}
                </DetailItem>
                <DetailItem label="Created">
                  {formatInvoiceDate(invoice.createdAt) || '—'}
                </DetailItem>
                <DetailItem label="Last updated">
                  {formatInvoiceDate(invoice.updatedAt) || '—'}
                </DetailItem>
                {invoice.voidReason ? (
                  <div className="sm:col-span-2 lg:col-span-3">
                    <DetailItem label="Void reason">
                      {invoice.voidReason}
                    </DetailItem>
                  </div>
                ) : null}
              </dl>
            </section>

            <section
              className="admin-panel p-5 sm:p-6"
              aria-labelledby="invoice-lines-heading"
            >
              <h2
                id="invoice-lines-heading"
                className="text-lg font-semibold"
              >
                Line items
              </h2>
              <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                Amounts are in {currency} minor units and formatted for
                display.
              </p>
              <div className="mt-4">
                <DataTable
                  caption="Invoice line items"
                  columns={lineColumns}
                  rows={invoice.lines}
                  rowKey={(line, index) =>
                    `${index}-${line.description || line.kind}`
                  }
                  empty={
                    <EmptyState
                      variant="inline"
                      title="No line items."
                      description="This invoice has no line items recorded."
                    />
                  }
                  minWidthClass="min-w-[720px]"
                />
              </div>
            </section>

            <section
              className="admin-panel p-5 sm:p-6"
              aria-labelledby="invoice-totals-heading"
            >
              <h2
                id="invoice-totals-heading"
                className="text-lg font-semibold"
              >
                Totals
              </h2>
              <dl className="mt-5 max-w-md divide-y divide-line-soft border-y border-line-soft">
                {totalRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 py-2.5 text-sm"
                  >
                    <dt className="text-ink-soft">{row.label}</dt>
                    <dd
                      className={
                        row.strong
                          ? 'font-semibold text-ink'
                          : 'text-ink-soft'
                      }
                    >
                      <Money
                        amount={row.amount}
                        currency={currency}
                        minor
                      />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <section
              className="admin-panel p-5 sm:p-6"
              aria-labelledby="invoice-credit-notes-heading"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="invoice-credit-notes-heading"
                  className="text-lg font-semibold"
                >
                  Credit notes
                </h2>
                <p className="text-[13px] text-ink-muted">
                  <span className="tabular-nums">{creditNotes.length}</span>{' '}
                  {creditNotes.length === 1 ? 'credit note' : 'credit notes'}
                </p>
              </div>
              <div className="mt-4">
                <DataTable
                  caption="Credit notes"
                  columns={creditNoteColumns}
                  rows={creditNotes}
                  rowKey={(note) =>
                    note.id || note.creditNoteNumber || note.issuedAt
                  }
                  empty={
                    <EmptyState
                      variant="inline"
                      title="No credit notes yet."
                      description="Credit notes issued against this invoice will appear here."
                    />
                  }
                  minWidthClass="min-w-[860px]"
                />
              </div>
              {!hasCreditNotes ? (
                <p className="mt-3 text-[13px] leading-[18px] text-ink-muted">
                  The API returns the issued credit notes for this invoice.
                </p>
              ) : null}
            </section>
          </div>

          <aside className="space-y-4">
            <section className="admin-panel p-5">
              <h2 className="text-base font-semibold">Actions</h2>
              {!canManage ? (
                <p className="mt-2 text-sm leading-[22px] text-ink-soft">
                  You have read-only access to invoices. Issuing, voiding and
                  crediting require the invoices.manage permission.
                </p>
              ) : isVoid ? (
                <p className="mt-2 text-sm leading-[22px] text-ink-soft">
                  This invoice is void. No further actions are available.
                </p>
              ) : (
                <>
                  <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                    Voiding is only possible while the invoice has no payments
                    or credit notes. Every change is recorded in the audit
                    trail.
                  </p>
                  <div className="mt-4">
                    <Button
                      variant="danger-subtle"
                      onClick={() => setVoidOpen(true)}
                    >
                      Void invoice
                    </Button>
                  </div>
                </>
              )}
            </section>

            {canManage && !isVoid ? (
              <IssueCreditNoteForm
                invoice={invoice}
                onIssued={handleIssued}
                onUnauthorized={handleUnauthorized}
              />
            ) : null}
          </aside>
        </div>
      </div>

      <VoidInvoiceDialog
        open={voidOpen}
        invoice={invoice}
        onClose={() => setVoidOpen(false)}
        onVoided={handleVoided}
        onUnauthorized={handleUnauthorized}
      />
    </AdminShell>
  );
}
