import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import DateRangeFields from '../../../components/finance/DateRangeFields';
import PayoutActions from '../../../components/finance/PayoutActions';
import { PayoutStatusBadge } from '../../../components/finance/FinanceBadges';
import {
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  InlineMessage,
  Money,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  FINANCE_CURRENCIES,
  FINANCE_PAGE_SIZE,
  PAYOUT_PROVIDERS,
  PAYOUT_PROVIDER_LABELS,
  PAYOUT_SORT_OPTIONS,
  PAYOUT_STATUSES,
  PAYOUT_STATUS_LABELS,
  formatFinanceDateTime,
  getPayoutReference,
  payoutProviderLabel,
} from '../../../lib/finance';
import { userDisplayName } from '../../../lib/users';

const DEFAULT_SORT = 'createdAt:desc';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  ...PAYOUT_STATUSES.map((status) => ({
    value: status,
    label: PAYOUT_STATUS_LABELS[status],
  })),
];

const PROVIDER_FILTERS = [
  { value: '', label: 'All' },
  ...PAYOUT_PROVIDERS.map((provider) => ({
    value: provider,
    label: PAYOUT_PROVIDER_LABELS[provider],
  })),
];

const CURRENCY_FILTERS = [
  { value: '', label: 'All' },
  ...FINANCE_CURRENCIES.map((currency) => ({
    value: currency,
    label: currency,
  })),
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function PayoutsPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState({
    status: '',
    provider: '',
    currency: '',
    from: '',
    to: '',
  });
  const [sortBy, setSortBy] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [payouts, setPayouts] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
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
      if (filters.currency) params.set('currency', filters.currency);
      if (filters.from) params.set('from', filters.from);
      if (filters.to) params.set('to', filters.to);

      try {
        const payload = await adminRequest(
          `/api/admin/payouts?${params.toString()}`,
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

        setPayouts(Array.isArray(payload?.payouts) ? payload.payouts : []);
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
            'We could not load payouts. Please try again.'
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
    setFilters({
      status: '',
      provider: '',
      currency: '',
      from: '',
      to: '',
    });
    setSortBy(DEFAULT_SORT);
  };

  const columns = [
    {
      key: 'payout',
      header: 'Payout',
      cellClassName: 'align-middle',
      render: (payout) => (
        <Link
          href={`/finance/payouts/${encodeURIComponent(payout.id)}`}
          className="font-medium text-ink underline-offset-4 hover:underline"
        >
          {getPayoutReference(payout)}
        </Link>
      ),
    },
    {
      key: 'recipient',
      header: 'Recipient',
      cellClassName: 'align-middle',
      render: (payout) =>
        payout.recipient && typeof payout.recipient === 'object' ? (
          <Link
            href={`/people/${encodeURIComponent(payout.recipient.id)}`}
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            {userDisplayName(payout.recipient)}
          </Link>
        ) : (
          <span className="text-ink-muted">—</span>
        ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      cellClassName: 'align-middle',
      render: (payout) => (
        <Money
          amount={payout.amountMinor}
          currency={payout.currency || 'USD'}
          minor
          className="font-medium text-ink"
        />
      ),
    },
    {
      key: 'provider',
      header: 'Provider',
      cellClassName: 'align-middle',
      render: (payout) => (
        <span className="text-sm text-ink">
          {payoutProviderLabel(payout.provider)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-middle',
      render: (payout) => <PayoutStatusBadge status={payout.status} />,
    },
    {
      key: 'processedAt',
      header: 'Processed',
      cellClassName: 'align-middle',
      render: (payout) => (
        <span className="text-[13px] leading-[18px] text-ink-muted">
          {formatFinanceDateTime(payout.processedAt) || '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cellClassName: 'align-middle',
      render: (payout) => (
        <PayoutActions
          payout={payout}
          onNotice={(message) => {
            setNotice(message);
            setReloadKey((key) => key + 1);
          }}
        />
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Payouts"
      description="Pay guides and operators from the platform ledger."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {hasPermission(admin, 'managePayments') ? (
            <Button
              size="sm"
              onClick={() => router.push('/finance/payouts/new')}
            >
              New payout
            </Button>
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            loading={status === 'loading'}
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Refresh
          </Button>
        </div>
      }
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="admin-panel p-5 sm:p-6">
        <div className="grid gap-5 lg:grid-cols-3">
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Payout status
            </p>
            <FilterChips
              label="Filter payouts by status"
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
              label="Filter payouts by provider"
              options={PROVIDER_FILTERS}
              value={filters.provider}
              onChange={(value) => updateFilter({ provider: value })}
            />
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Currency
            </p>
            <FilterChips
              label="Filter payouts by currency"
              options={CURRENCY_FILTERS}
              value={filters.currency}
              onChange={(value) => updateFilter({ currency: value })}
            />
          </div>
        </div>

        <div className="mt-5">
          <DateRangeFields
            idPrefix="payouts"
            from={filters.from}
            to={filters.to}
            onChange={(field, value) => updateFilter({ [field]: value })}
          />
          <p className="mt-2 text-[13px] leading-[18px] text-ink-muted">
            Date filters apply to when the payout record was created.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-4">
          <FormField
            id="payouts-sort"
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
                {PAYOUT_SORT_OPTIONS.map((option) => (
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
          caption="Payouts"
          columns={columns}
          rows={payouts}
          loading={status === 'loading'}
          loadingLabel="Loading payouts…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load payouts."
          onRetry={() => setReloadKey((key) => key + 1)}
          empty={
            <EmptyState
              variant="inline"
              title="No payouts match these filters."
              description="Try another status, provider, currency or date range."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[1100px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'payout' : 'payouts'}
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
