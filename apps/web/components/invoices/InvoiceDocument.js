import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import { formatInvoiceDate } from '../../lib/invoices';
import InvoiceStatusBadge from './InvoiceStatusBadge';
import InvoicePrintStyles from './InvoicePrintStyles';

function amountLabel(amountMinor, currency) {
  return formatMinorAmount(amountMinor, currency) || '—';
}

function kindLabel(kind) {
  return String(kind).replace(/_/g, ' ');
}

export default function InvoiceDocument({ invoice }) {
  if (!invoice) return null;

  const currency = invoice.currency || 'USD';
  const lines = Array.isArray(invoice.lines) ? invoice.lines : [];
  const creditNotes = Array.isArray(invoice.creditNotes)
    ? invoice.creditNotes
    : [];
  const isVoid = invoice.status === 'void';

  return (
    <article
      aria-labelledby="invoice-document-heading"
      className="invoice-document rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8 print:rounded-none print:border-0 print:p-0 print:shadow-none"
    >
      <InvoicePrintStyles />

      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ebe8e1] pb-6">
        <div className="min-w-0">
          <p className="eyebrow">Visit Zimbabwe</p>
          <h2
            id="invoice-document-heading"
            className="mt-2 break-words text-2xl font-semibold tracking-[-0.02em] sm:text-3xl"
          >
            Invoice {invoice.invoiceNumber}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Invoice number: {invoice.invoiceNumber || '—'}
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <InvoiceStatusBadge status={invoice.status} className="text-sm" />
          <p className="text-sm font-medium text-ink-soft">{currency}</p>
        </div>
      </header>

      {isVoid ? (
        <p
          role="note"
          className="mt-6 rounded-2xl border border-[#e6b8ae] bg-[#fdf0ed] px-4 py-3 text-sm font-medium leading-6 text-[#8f2d1e] print:border-black print:bg-white print:text-black"
        >
          This invoice has been voided
          {invoice.voidedAt
            ? ` on ${formatInvoiceDate(invoice.voidedAt)}`
            : ''}
          . It is not payable.
        </p>
      ) : null}

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Billed to
          </h3>
          <p className="mt-2 text-sm font-medium text-ink">
            {invoice.billingName || 'Traveller'}
          </p>
          {invoice.billingEmail ? (
            <p className="mt-0.5 break-all text-sm text-ink-soft">
              {invoice.billingEmail}
            </p>
          ) : null}
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-ink-muted">Issued</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {formatInvoiceDate(invoice.issuedAt) || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Due</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {formatInvoiceDate(invoice.dueAt) || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Paid</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {formatInvoiceDate(invoice.paidAt) || 'Not paid'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Voided</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {formatInvoiceDate(invoice.voidedAt) || '—'}
            </dd>
          </div>
        </dl>
      </div>

      <section aria-labelledby="invoice-lines-heading" className="mt-8">
        <h3
          id="invoice-lines-heading"
          className="text-base font-semibold tracking-[-0.01em]"
        >
          Line items
        </h3>

        {lines.length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">
            No line items are recorded on this invoice.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto print:overflow-visible">
            <table className="w-full min-w-[480px] border-collapse text-left text-sm print:min-w-0">
              <thead>
                <tr className="border-b border-[#ebe8e1] text-[0.6875rem] uppercase tracking-[0.12em] text-ink-muted">
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Description
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2 text-right font-semibold"
                  >
                    Qty
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2 text-right font-semibold"
                  >
                    Unit amount
                  </th>
                  <th
                    scope="col"
                    className="py-2 pl-3 text-right font-semibold"
                  >
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line, index) => (
                  <tr
                    key={`${line.description || 'line'}-${index}`}
                    className="border-b border-[#f1efe9] align-top last:border-0"
                  >
                    <td className="py-3 pr-3">
                      <p className="font-medium text-ink">
                        {line.description || 'Invoice item'}
                      </p>
                      {line.kind ? (
                        <p className="mt-0.5 text-xs capitalize text-ink-muted">
                          Kind: {kindLabel(line.kind)}
                        </p>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                      {line.quantity ?? '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                      {amountLabel(line.unitAmountMinor, currency)}
                    </td>
                    <td className="whitespace-nowrap py-3 pl-3 text-right font-medium tabular-nums">
                      {amountLabel(line.totalMinor, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="mt-6 flex justify-end">
        <dl className="w-full max-w-sm space-y-2 text-sm">
          <div className="flex justify-between gap-6">
            <dt className="text-ink-soft">Subtotal</dt>
            <dd className="tabular-nums">
              {amountLabel(invoice.subtotalMinor, currency)}
            </dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-ink-soft">Discount</dt>
            <dd className="tabular-nums">
              {amountLabel(invoice.discountMinor, currency)}
            </dd>
          </div>
          <div className="flex justify-between gap-6 border-t border-[#ebe8e1] pt-2 text-base font-semibold text-ink">
            <dt>Total</dt>
            <dd className="tabular-nums">
              {amountLabel(invoice.totalMinor, currency)}
            </dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-ink-soft">Amount paid</dt>
            <dd className="tabular-nums">
              {amountLabel(invoice.amountPaidMinor, currency)}
            </dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-ink-soft">Credited</dt>
            <dd className="tabular-nums">
              {amountLabel(invoice.creditedMinor, currency)}
            </dd>
          </div>
          <div className="flex justify-between gap-6 border-t border-[#ebe8e1] pt-2 text-base font-semibold text-ink">
            <dt>Balance</dt>
            <dd className="tabular-nums">
              {amountLabel(invoice.balanceMinor, currency)}
            </dd>
          </div>
        </dl>
      </div>

      <section
        aria-labelledby="invoice-credit-notes-heading"
        className="mt-8 border-t border-[#ebe8e1] pt-6"
      >
        <h3
          id="invoice-credit-notes-heading"
          className="text-base font-semibold tracking-[-0.01em]"
        >
          Credit notes
        </h3>

        {creditNotes.length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">
            No credit notes have been issued for this invoice.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto print:overflow-visible">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm print:min-w-0">
              <thead>
                <tr className="border-b border-[#ebe8e1] text-[0.6875rem] uppercase tracking-[0.12em] text-ink-muted">
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Credit note
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Reason
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2 text-right font-semibold"
                  >
                    Amount
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    Issued
                  </th>
                  <th scope="col" className="py-2 pl-3 font-semibold">
                    Voided
                  </th>
                </tr>
              </thead>
              <tbody>
                {creditNotes.map((note, index) => (
                  <tr
                    key={`${note.creditNoteNumber || 'credit-note'}-${index}`}
                    className="border-b border-[#f1efe9] align-top last:border-0"
                  >
                    <td className="whitespace-nowrap py-3 pr-3 font-medium text-ink">
                      {note.creditNoteNumber || '—'}
                    </td>
                    <td className="py-3 px-3 text-ink-soft">
                      {note.reason || '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                      {amountLabel(note.amountMinor, note.currency || currency)}
                      <span className="block text-xs text-ink-muted">
                        {note.currency || currency}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 capitalize">
                      {String(note.status || '—').replace(/_/g, ' ')}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      {formatInvoiceDate(note.issuedAt) || '—'}
                    </td>
                    <td className="whitespace-nowrap py-3 pl-3">
                      {formatInvoiceDate(note.voidedAt) || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="mt-8 border-t border-[#ebe8e1] pt-4 text-xs leading-5 text-ink-muted">
        This is a saved snapshot of the invoice. Amounts are shown in {currency}.
        Quote invoice number {invoice.invoiceNumber || '—'} if you need to get
        in touch about it.
      </p>
    </article>
  );
}
