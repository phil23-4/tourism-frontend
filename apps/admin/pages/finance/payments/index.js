import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import DateRangeFields from '../../../components/finance/DateRangeFields';
import { PaymentStatusBadge } from '../../../components/finance/FinanceBadges';
import {
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  Money,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  FINANCE_PAGE_SIZE,
  PAYMENT_PROVIDERS,
  PAYMENT_PROVIDER_LABELS,
  PAYMENT_SORT_OPTIONS,
  PAYMENT_STATUSES,
  PAYMENT_STATUS_LABELS,
  formatFinanceDateTime,
  getPaymentReference,
  paymentMethodLabel,
  paymentPurposeLabel,
  paymentProviderLabel,
} from '../../../lib/finance';
import {
  bookingStatusLabel,
  getBookingReference,
} from '../../../lib/bookings';
import { userDisplayName } from '../../../lib/users';

const DEFAULT_SORT = 'createdAt:desc';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  ...PAYMENT_STATUSES.map((status) => ({
    value: status,
    label: PAYMENT_STATUS_LABELS[status],
  })),
];

const PROVIDER_FILTERS = [
  { value: '', label: 'All' },
  ...PAYMENT_PROVIDERS.map((provider) => ({
    value: provider,
    label: PAYMENT_PROVIDER_LABELS[provider],
  })),
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function PaymentsPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState({
    status: '',
    provider: '',
    from: '',
    to: '',
  });
  const [sortBy, setSortBy] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [payments, setPayments] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(FINANCE_PAGE_SIZE),
        sortBy,
      });

      if (filters.status) params.set('status', filters.status);
      if (filters.provider) params.set('provider', filters.provider);
      if (filters.from) params.set('from', filters.from);
      if (filters.to) params.set('to', filters.to);

      try {
        const payload = await adminRequest(
          `/api/admin/payments?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        const nextTotalPages = Math.max(
          0,
          Number(payload?.totalPages) || 0
        );
        const maxPage = Math.max(1, nextTotalPages);

        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setPayments(Array.isArray(payload?.payments) ? payload.payments : []);
        setTotalPages(nextTotalPages);
        setTotalResults(Math.max(0, Number(payload?.totalResults) || 0));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load payments. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, page, reloadKey, router, sortBy]);

  const updateFilter = (patch) => {
    setPage(1);
    setFilters((current) => ({ ...current, ...patch }));
  };

  const clearFilters = () => {
    setPage(1);
    setFilters({ status: '', provider: '', from: '', to: '' });
    setSortBy(DEFAULT_SORT);
  };

  const columns = [
    {
      key: 'payment',
      header: 'Payment',
      cellClassName: 'align-middle',
      render: (payment) => (
        <div className="min-w-[180px]">
          <Link
            href={`/finance/payments/${encodeURIComponent(payment.id)}`}
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            {getPaymentReference(payment)}
          </Link>
          <p className="mt-1 truncate text-[13px] leading-[18px] text-ink-muted">
            {payment.user && typeof payment.user === 'object'
              ? userDisplayName(payment.user)
              : 'Traveller unavailable'}
          </p>
        </div>
      ),
    },
    {
      key: 'booking',
      header: 'Booking',
      cellClassName: 'align-middle',
      render: (payment) => {
        const booking = payment.booking;

        if (!booking || typeof booking !== 'object') {
          return <span className="text-ink-muted">—</span>;
        }

        return (
          <div>
            <Link
              href={`/bookings/${encodeURIComponent(booking.id)}`}
              className="font-medium text-ink underline-offset-4 hover:underline"
            >
              {getBookingReference(booking) || 'Booking'}
            </Link>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              {bookingStatusLabel(booking.status)}
            </p>
          </div>
        );
      },
    },
    {
      key: 'provider',
      header: 'Provider',
      cellClassName: 'align-middle',
      render: (payment) => (
        <div>
          <p className="text-sm text-ink">
            {paymentProviderLabel(payment.provider)}
          </p>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            {paymentMethodLabel(payment.method)}
          </p>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            {paymentPurposeLabel(payment.purpose)}
          </p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      cellClassName: 'align-middle',
      render: (payment) => (
        <div>
          <Money
            amount={payment.amountMinor}
            currency={payment.currency || 'USD'}
            minor
            className="font-medium text-ink"
          />
          {Number(payment.refundedAmountMinor) > 0 ? (
            <p className="mt-0.5 text-[13px] leading-[18px] text-ink-muted">
              Refunded{' '}
              <Money
                amount={payment.refundedAmountMinor}
                currency={payment.currency || 'USD'}
                minor
              />
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-middle',
      render: (payment) => <PaymentStatusBadge status={payment.status} />,
    },
    {
      key: 'paidAt',
      header: 'Paid',
      cellClassName: 'align-middle',
      render: (payment) => (
        <span className="text-[13px] leading-[18px] text-ink-muted">
          {formatFinanceDateTime(payment.paidAt) || '—'}
        </span>
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Payments"
      description="Review payment attempts, reconcile provider state and manage refunds."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={() => setReloadKey((key) => key + 1)}
        >
          Refresh
        </Button>
      }
    >
      <div className="admin-panel p-5 sm:p-6">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Payment status
            </p>
            <FilterChips
              label="Filter payments by status"
              options={STATUS_FILTERS}
              value={filters.status}
              onChange={(value) => updateFilter({ status: value })}
            />
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Provider
            </p>
            <FilterChips
              label="Filter payments by provider"
              options={PROVIDER_FILTERS}
              value={filters.provider}
              onChange={(value) => updateFilter({ provider: value })}
            />
          </div>
        </div>

        <div className="mt-5">
          <DateRangeFields
            idPrefix="payments"
            from={filters.from}
            to={filters.to}
            onChange={(field, value) => updateFilter({ [field]: value })}
          />
          <p className="mt-2 text-[13px] leading-[18px] text-ink-muted">
            Date filters apply to when the payment record was created.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-4">
          <FormField
            id="payments-sort"
            label="Sort"
            className="w-full sm:w-[220px]"
          >
            {({ id }) => (
              <select
                id={id}
                value={sortBy}
                onChange={(event) => {
                  setPage(1);
                  setSortBy(event.target.value);
                }}
                className="admin-field"
              >
                {PAYMENT_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <Button type="button" variant="soft" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </div>

      <div className="mt-6">
        <DataTable
          caption="Payments"
          columns={columns}
          rows={payments}
          loading={status === 'loading'}
          loadingLabel="Loading payments…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load payments."
          onRetry={() => setReloadKey((key) => key + 1)}
          empty={
            <EmptyState
              variant="inline"
              title="No payments match these filters."
              description="Try another status, provider or date range."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[1080px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'payment' : 'payments'}
          </p>
          {totalPages > 1 ? (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          ) : null}
        </div>
      ) : null}
    </AdminShell>
  );
}
