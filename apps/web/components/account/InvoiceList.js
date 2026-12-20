import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import InvoiceStatusBadge from '../invoices/InvoiceStatusBadge';
import Pagination from '../Pagination';
import {
  INVOICE_CURRENCIES,
  INVOICE_LIST_DEFAULT_LIMIT,
  INVOICE_STATUSES,
  formatInvoiceDate,
  invoiceStatusLabel,
} from '../../lib/invoices';
import { clientRequest } from '../../lib/client-request';
import {
  sessionNoticeFromError,
  signInPath,
} from '../../lib/session-notice';

const PAGE_LIMITS = [10, 25, 50];

function invoiceTotalLabel(invoice, key) {
  return formatMinorAmount(invoice[key], invoice.currency) || '—';
}

export default function InvoiceList() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState('');
  const [currencyFilter, setCurrencyFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(INVOICE_LIST_DEFAULT_LIMIT);
  const [invoices, setInvoices] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [loadState, setLoadState] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoadState('loading');
      setError('');

      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', String(limit));
      if (statusFilter) params.set('status', statusFilter);
      if (currencyFilter) params.set('currency', currencyFilter);

      try {
        const payload = await clientRequest(
          `/api/account/invoices?${params.toString()}`
        );

        if (!active) return;

        const data = payload?.invoices || {};
        const results = Array.isArray(data.results) ? data.results : [];
        const resolvedTotalPages = Math.max(1, Number(data.totalPages) || 1);

        // A refresh can leave us past the last page (e.g. after a filter
        // change in another tab). Step back and let the effect reload.
        if (page > resolvedTotalPages) {
          setPage(resolvedTotalPages);
          return;
        }

        setInvoices(results);
        setTotalPages(resolvedTotalPages);
        setTotalResults(Math.max(0, Number(data.totalResults) || 0));
        setLoadState('ready');
      } catch (requestError) {
        if (!active) return;

        if (requestError?.status === 401) {
          router.replace(
            signInPath('/account/invoices', sessionNoticeFromError(requestError))
          );
          return;
        }

        setError(
          requestError?.message ||
            'We could not load your invoices. Please try again.'
        );
        setLoadState('error');
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [page, limit, statusFilter, currencyFilter, reloadKey, router]);

  const hasFilters = Boolean(statusFilter || currencyFilter);

  function clearFilters() {
    setStatusFilter('');
    setCurrencyFilter('');
    setPage(1);
  }

  if (loadState === 'loading' && invoices.length === 0) {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <p className="sr-only">Loading your invoices…</p>
        {[0, 1].map((index) => (
          <div
            key={index}
            className="rounded-2xl border border-[#ebe8e1] bg-white p-5 sm:p-6"
          >
            <div className="h-4 w-40 animate-pulse rounded-full bg-[#f3f1eb]" />
            <div className="mt-3 h-3 w-28 animate-pulse rounded-full bg-[#f3f1eb]" />
            <div className="mt-5 grid grid-cols-3 gap-4">
              <div className="h-4 animate-pulse rounded-full bg-[#f7f6f2]" />
              <div className="h-4 animate-pulse rounded-full bg-[#f7f6f2]" />
              <div className="h-4 animate-pulse rounded-full bg-[#f7f6f2]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (loadState === 'error') {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-[#f0d6d1] bg-[#fdf5f3] p-5"
      >
        <p className="text-sm leading-6 text-ink-soft">{error}</p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="btn-dark btn-sm mt-4"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="invoice-status-filter"
            className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
          >
            Status
          </label>
          <select
            id="invoice-status-filter"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="field mt-1.5"
          >
            <option value="">All statuses</option>
            {INVOICE_STATUSES.map((value) => (
              <option key={value} value={value}>
                {invoiceStatusLabel(value)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="invoice-currency-filter"
            className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
          >
            Currency
          </label>
          <select
            id="invoice-currency-filter"
            value={currencyFilter}
            onChange={(event) => {
              setCurrencyFilter(event.target.value);
              setPage(1);
            }}
            className="field mt-1.5"
          >
            <option value="">All currencies</option>
            {INVOICE_CURRENCIES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="invoice-limit-filter"
            className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
          >
            Per page
          </label>
          <select
            id="invoice-limit-filter"
            value={limit}
            onChange={(event) => {
              setLimit(Number(event.target.value));
              setPage(1);
            }}
            className="field mt-1.5"
          >
            {PAGE_LIMITS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p
          role="status"
          aria-live="polite"
          className="text-sm text-ink-muted"
        >
          {loadState === 'loading'
            ? 'Loading…'
            : `${totalResults} invoice${totalResults === 1 ? '' : 's'}`}
        </p>
        {hasFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      {invoices.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-[#d8d3ca] bg-[#fbfaf7] px-6 py-12 text-center">
          <p className="text-sm text-ink-muted">
            {hasFilters
              ? 'No invoices match these filters.'
              : 'You have no invoices yet. Invoices issued for your bookings will appear here.'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="btn-outline btn-sm mt-5"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {invoices.map((invoice) => (
            <li
              key={invoice.id}
              className="rounded-2xl border border-[#ebe8e1] bg-white transition hover:border-[#cfcabf]"
            >
              <Link
                href={`/account/invoices/${invoice.id}`}
                className="group block rounded-2xl p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold tracking-[-0.01em] text-ink">
                      {invoice.invoiceNumber || 'Invoice'}
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">
                      Issued{' '}
                      {formatInvoiceDate(invoice.issuedAt) || '—'}
                    </p>
                  </div>
                  <InvoiceStatusBadge status={invoice.status} />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-ink-muted">Total</dt>
                    <dd className="mt-0.5 font-medium tabular-nums text-ink">
                      {invoiceTotalLabel(invoice, 'totalMinor')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-muted">Balance</dt>
                    <dd className="mt-0.5 font-medium tabular-nums text-ink">
                      {invoiceTotalLabel(invoice, 'balanceMinor')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-muted">Due</dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      {formatInvoiceDate(invoice.dueAt) || '—'}
                    </dd>
                  </div>
                </dl>

                <span className="mt-4 inline-flex text-sm font-medium text-ink underline-offset-4 group-hover:underline">
                  View invoice →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <div className="mt-8">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(nextPage) => {
              if (nextPage < 1 || nextPage > totalPages) return;
              setPage(nextPage);
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
