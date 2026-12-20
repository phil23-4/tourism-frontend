import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../components/AdminShell';
import DateRangeFields from '../../components/finance/DateRangeFields';
import {
  LedgerTypeBadge,
} from '../../components/finance/FinanceBadges';
import LedgerSummary from '../../components/finance/LedgerSummary';
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  Money,
  Pagination,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import {
  FINANCE_CURRENCIES,
  FINANCE_PAGE_SIZE,
  LEDGER_DIRECTIONS,
  LEDGER_DIRECTION_LABELS,
  LEDGER_SORT_OPTIONS,
  LEDGER_TYPES,
  LEDGER_TYPE_LABELS,
  formatFinanceDateTime,
  ledgerAccountLabel,
  ledgerDirectionLabel,
  ledgerTypeLabel,
} from '../../lib/finance';

const DEFAULT_SORT = 'createdAt:desc';

const TYPE_FILTERS = [
  { value: '', label: 'All' },
  ...LEDGER_TYPES.map((type) => ({
    value: type,
    label: LEDGER_TYPE_LABELS[type],
  })),
];

const CURRENCY_FILTERS = [
  { value: '', label: 'All' },
  ...FINANCE_CURRENCIES.map((currency) => ({
    value: currency,
    label: currency,
  })),
];

const DIRECTION_FILTERS = [
  { value: '', label: 'All' },
  ...LEDGER_DIRECTIONS.map((direction) => ({
    value: direction,
    label: LEDGER_DIRECTION_LABELS[direction],
  })),
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function LedgerPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState({
    type: '',
    currency: '',
    direction: '',
    from: '',
    to: '',
  });
  const [sortBy, setSortBy] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [entries, setEntries] = useState([]);
  const [totals, setTotals] = useState([]);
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

      if (filters.type) params.set('type', filters.type);
      if (filters.currency) params.set('currency', filters.currency);
      if (filters.direction) params.set('direction', filters.direction);
      if (filters.from) params.set('from', filters.from);
      if (filters.to) params.set('to', filters.to);

      try {
        const payload = await adminRequest(
          `/api/admin/ledger?${params.toString()}`,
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

        setEntries(Array.isArray(payload?.entries) ? payload.entries : []);
        setTotals(Array.isArray(payload?.totals) ? payload.totals : []);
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
            'We could not load the ledger. Please try again.'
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
      type: '',
      currency: '',
      direction: '',
      from: '',
      to: '',
    });
    setSortBy(DEFAULT_SORT);
  };

  const columns = [
    {
      key: 'createdAt',
      header: 'Date',
      cellClassName: 'align-top',
      render: (entry) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatFinanceDateTime(entry.createdAt) || '—'}
        </span>
      ),
    },
    {
      key: 'entry',
      header: 'Entry',
      cellClassName: 'align-top',
      render: (entry) => (
        <div className="min-w-[200px] max-w-[360px]">
          <LedgerTypeBadge type={entry.type} />
          <p className="mt-1.5 line-clamp-2 text-sm leading-[22px] text-ink-soft">
            {entry.description || ledgerTypeLabel(entry.type)}
          </p>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            {ledgerAccountLabel(entry.account)}
          </p>
        </div>
      ),
    },
    {
      key: 'direction',
      header: 'Direction',
      cellClassName: 'align-top',
      render: (entry) => (
        <Badge tone={entry.direction === 'in' ? 'positive' : 'neutral'}>
          {ledgerDirectionLabel(entry.direction)}
        </Badge>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      cellClassName: 'align-top',
      render: (entry) => (
        <Money
          amount={entry.amountMinor}
          currency={entry.currency || 'USD'}
          minor
          className="font-medium text-ink"
        />
      ),
    },
    {
      key: 'references',
      header: 'References',
      cellClassName: 'align-top',
      render: (entry) => {
        const links = [];

        if (entry.payment) {
          links.push({
            key: 'payment',
            label: 'Payment',
            href: `/finance/payments/${encodeURIComponent(entry.payment)}`,
          });
        }
        if (entry.booking) {
          links.push({
            key: 'booking',
            label: 'Booking',
            href: `/bookings/${encodeURIComponent(entry.booking)}`,
          });
        }
        if (entry.refund && entry.payment) {
          links.push({
            key: 'refund',
            label: 'Refund',
            href: `/finance/payments/${encodeURIComponent(
              entry.payment
            )}`,
          });
        }
        if (entry.payout) {
          links.push({
            key: 'payout',
            label: 'Payout',
            href: `/finance/payouts/${encodeURIComponent(entry.payout)}`,
          });
        }

        if (links.length === 0) {
          return <span className="text-ink-muted">—</span>;
        }

        return (
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {links.map((link) => (
              <Link
                key={link.key}
                href={link.href}
                className="text-[13px] font-medium text-ink underline underline-offset-4"
              >
                {link.label}
              </Link>
            ))}
          </div>
        );
      },
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Ledger"
      description="Immutable record of charges, refunds, payouts, promotions, gift cards and adjustments."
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
        <div className="grid gap-5 lg:grid-cols-3">
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">Type</p>
            <FilterChips
              label="Filter ledger by type"
              options={TYPE_FILTERS}
              value={filters.type}
              onChange={(value) => updateFilter({ type: value })}
            />
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Currency
            </p>
            <FilterChips
              label="Filter ledger by currency"
              options={CURRENCY_FILTERS}
              value={filters.currency}
              onChange={(value) => updateFilter({ currency: value })}
            />
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Direction
            </p>
            <FilterChips
              label="Filter ledger by direction"
              options={DIRECTION_FILTERS}
              value={filters.direction}
              onChange={(value) => updateFilter({ direction: value })}
            />
          </div>
        </div>

        <div className="mt-5">
          <DateRangeFields
            idPrefix="ledger"
            from={filters.from}
            to={filters.to}
            onChange={(field, value) => updateFilter({ [field]: value })}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-4">
          <FormField
            id="ledger-sort"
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
                {LEDGER_SORT_OPTIONS.map((option) => (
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

      {totals.length > 0 ? (
        <div className="mt-6">
          <LedgerSummary totals={totals} />
          <p className="mt-3 text-[13px] leading-[18px] text-ink-muted">
            Filtered totals currently cover charges, refunds, payouts and
            adjustments. Promotion and gift-card entries are listed but are not
            yet included in these totals.
          </p>
        </div>
      ) : null}

      <div className="mt-6">
        <DataTable
          caption="Ledger entries"
          columns={columns}
          rows={entries}
          loading={status === 'loading'}
          loadingLabel="Loading ledger…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load the ledger."
          onRetry={() => setReloadKey((key) => key + 1)}
          empty={
            <EmptyState
              variant="inline"
              title="No ledger entries match these filters."
              description="Try another type, currency, direction or date range."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[1050px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'entry' : 'entries'}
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
