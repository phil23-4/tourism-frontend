import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import PayoutAccountActions from '../../../components/finance/PayoutAccountActions';
import StartOnboardingButton from '../../../components/finance/StartOnboardingButton';
import OnboardingLinkNotice from '../../../components/finance/OnboardingLinkNotice';
import { PayoutAccountStatusBadge } from '../../../components/finance/FinanceBadges';
import UserAvatar from '../../../components/people/UserAvatar';
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  InlineMessage,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  FINANCE_PAGE_SIZE,
  PAYOUT_ACCOUNT_SORT_OPTIONS,
  PAYOUT_ACCOUNT_STATUSES,
  PAYOUT_ACCOUNT_STATUS_LABELS,
  formatFinanceDateTime,
  payoutProviderLabel,
} from '../../../lib/finance';
import { userDisplayName } from '../../../lib/users';

const DEFAULT_SORT = 'createdAt:desc';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  ...PAYOUT_ACCOUNT_STATUSES.map((status) => ({
    value: status,
    label: PAYOUT_ACCOUNT_STATUS_LABELS[status],
  })),
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function PayoutAccountsPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState({ status: '' });
  const [sortBy, setSortBy] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [accounts, setAccounts] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [onboardingLink, setOnboardingLink] = useState(null);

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

      try {
        const payload = await adminRequest(
          `/api/admin/payout-accounts?${params.toString()}`,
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

        setAccounts(Array.isArray(payload?.accounts) ? payload.accounts : []);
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
            'We could not load payout accounts. Please try again.'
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

  const columns = [
    {
      key: 'person',
      header: 'Person',
      cellClassName: 'align-middle',
      render: (account) => (
        <div className="flex min-w-[220px] items-center gap-3">
          <UserAvatar user={account.user} />
          <div className="min-w-0">
            <Link
              href={`/finance/payout-accounts/${encodeURIComponent(
                account.id
              )}`}
              className="block truncate font-medium text-ink underline-offset-4 hover:underline"
            >
              {userDisplayName(account.user)}
            </Link>
            <p className="mt-0.5 truncate text-[13px] leading-[18px] text-ink-muted">
              {account.user?.email || account.user?.username || '—'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-middle',
      render: (account) => (
        <PayoutAccountStatusBadge status={account.status} />
      ),
    },
    {
      key: 'provider',
      header: 'Provider',
      cellClassName: 'align-middle',
      render: (account) => (
        <span className="text-sm text-ink">
          {payoutProviderLabel(account.provider)}
        </span>
      ),
    },
    {
      key: 'capabilities',
      header: 'Capabilities',
      cellClassName: 'align-middle',
      render: (account) => (
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={account.chargesEnabled ? 'positive' : 'neutral'}>
            {account.chargesEnabled ? 'Charges on' : 'Charges off'}
          </Badge>
          <Badge tone={account.payoutsEnabled ? 'positive' : 'neutral'}>
            {account.payoutsEnabled ? 'Payouts on' : 'Payouts off'}
          </Badge>
        </div>
      ),
    },
    {
      key: 'requirements',
      header: 'Requirements',
      cellClassName: 'align-middle',
      render: (account) => {
        const due = Array.isArray(account.requirementsDue)
          ? account.requirementsDue.length
          : 0;
        const pastDue = Array.isArray(account.requirementsPastDue)
          ? account.requirementsPastDue.length
          : 0;

        return (
          <span className="text-[13px] leading-[18px] text-ink-muted">
            {due > 0 || pastDue > 0
              ? `${due} due${pastDue > 0 ? ` · ${pastDue} past due` : ''}`
              : 'None'}
          </span>
        );
      },
    },
    {
      key: 'lastSyncedAt',
      header: 'Last synced',
      cellClassName: 'align-middle',
      render: (account) => (
        <span className="text-[13px] leading-[18px] text-ink-muted">
          {formatFinanceDateTime(account.lastSyncedAt) || '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cellClassName: 'align-middle',
      render: (account) => (
        <PayoutAccountActions
          account={account}
          onUpdated={() => {
            setNotice('The payout account has been synced.');
            setReloadKey((key) => key + 1);
          }}
          onOnboardingLink={(payload) => {
            setOnboardingLink(payload);
            setNotice('');
          }}
        />
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Payout accounts"
      description="Stripe Connect Express accounts and onboarding state for guides and operators."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <StartOnboardingButton
            size="sm"
            onStarted={(payload) => {
              setOnboardingLink(payload);
              setNotice('');
              setReloadKey((key) => key + 1);
            }}
          />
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
      <OnboardingLinkNotice link={onboardingLink} />

      <div className="admin-panel mt-4 p-5 sm:p-6">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Account status
            </p>
            <FilterChips
              label="Filter payout accounts by status"
              options={STATUS_FILTERS}
              value={filters.status}
              onChange={(value) => {
                setPage(1);
                setFilters({ status: value });
              }}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-4">
          <FormField
            id="payout-accounts-sort"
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
                {PAYOUT_ACCOUNT_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <Button
            type="button"
            variant="soft"
            onClick={() => {
              setPage(1);
              setFilters({ status: '' });
              setSortBy(DEFAULT_SORT);
            }}
          >
            Clear filters
          </Button>
        </div>
      </div>

      <div className="mt-6">
        <DataTable
          caption="Payout accounts"
          columns={columns}
          rows={accounts}
          loading={status === 'loading'}
          loadingLabel="Loading payout accounts…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load payout accounts."
          onRetry={() => setReloadKey((key) => key + 1)}
          empty={
            <EmptyState
              variant="inline"
              title="No payout accounts match these filters."
              description="Start onboarding for a guide or clear the status filter."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setPage(1);
                    setFilters({ status: '' });
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[1150px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'account' : 'accounts'}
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
