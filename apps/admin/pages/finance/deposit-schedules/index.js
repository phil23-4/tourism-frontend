import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import DepositScheduleCreateForm from '../../../components/deposit-schedules/DepositScheduleCreateForm';
import DepositScheduleFilters from '../../../components/deposit-schedules/DepositScheduleFilters';
import DepositScheduleStatusBadge from '../../../components/deposit-schedules/DepositScheduleStatusBadge';
import BookingStatusBadge, {
  BookingPaymentBadge,
} from '../../../components/bookings/BookingStatusBadge';
import {
  Button,
  DataTable,
  EmptyState,
  InlineMessage,
  Money,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  DEPOSIT_SCHEDULE_PAGE_SIZE,
  depositScheduleAmounts,
  depositScheduleBooking,
  depositScheduleBookingId,
  depositScheduleErrorMessage,
  depositScheduleNextInstallment,
  depositSchedulePercentageLabel,
  formatDepositScheduleDateTime,
  normalizeDepositSchedule,
} from '../../../lib/deposit-schedules';

const EMPTY_FILTERS = {
  status: '',
  booking: '',
  dueBefore: '',
};

function money(amountMinor, currency, className = '') {
  return (
    <Money
      amount={amountMinor}
      currency={currency || 'USD'}
      minor
      className={className}
    />
  );
}

const COLUMNS = [
  {
    key: 'booking',
    header: 'Booking',
    cellClassName: 'align-top',
    render: (schedule) => {
      const booking = depositScheduleBooking(schedule);
      const bookingId = depositScheduleBookingId(schedule);

      return (
        <div className="min-w-[220px] max-w-[320px]">
          <p className="break-all font-mono text-[13px] leading-[18px] text-ink">
            {bookingId ? (
              <Link
                href={`/bookings/${encodeURIComponent(bookingId)}`}
                className="underline underline-offset-4"
              >
                {bookingId}
              </Link>
            ) : (
              '—'
            )}
          </p>
          {booking?.status || booking?.paymentStatus ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {booking?.status ? (
                <BookingStatusBadge status={booking.status} />
              ) : null}
              {booking?.paymentStatus ? (
                <BookingPaymentBadge status={booking.paymentStatus} />
              ) : null}
            </div>
          ) : null}
          {booking?.departureDate ? (
            <p className="mt-1.5 text-[13px] leading-[18px] text-ink-muted">
              Departs{' '}
              {formatDepositScheduleDateTime(booking.departureDate)}
            </p>
          ) : null}
        </div>
      );
    },
  },
  {
    key: 'currency',
    header: 'Currency',
    cellClassName: 'align-top',
    render: (schedule) => schedule.currency || '—',
  },
  {
    key: 'total',
    header: 'Total',
    align: 'right',
    cellClassName: 'align-top whitespace-nowrap',
    render: (schedule) =>
      money(schedule.totalMinor, schedule.currency, 'font-medium text-ink'),
  },
  {
    key: 'deposit',
    header: 'Deposit',
    align: 'right',
    cellClassName: 'align-top whitespace-nowrap',
    render: (schedule) => (
      <div>
        <span className="block text-[13px] leading-[18px] text-ink-muted">
          {depositSchedulePercentageLabel(schedule.depositPercentage)}
        </span>
        {money(
          schedule.depositAmountMinor,
          schedule.currency,
          'font-medium text-ink'
        )}
      </div>
    ),
  },
  {
    key: 'depositPaid',
    header: 'Deposit paid',
    align: 'right',
    cellClassName: 'align-top whitespace-nowrap',
    render: (schedule) =>
      money(schedule.depositPaidMinor, schedule.currency),
  },
  {
    key: 'balance',
    header: 'Balance',
    align: 'right',
    cellClassName: 'align-top whitespace-nowrap',
    render: (schedule) =>
      money(schedule.balanceAmountMinor, schedule.currency),
  },
  {
    key: 'balancePaid',
    header: 'Balance paid',
    align: 'right',
    cellClassName: 'align-top whitespace-nowrap',
    render: (schedule) =>
      money(schedule.balancePaidMinor, schedule.currency),
  },
  {
    key: 'remaining',
    header: 'Remaining',
    align: 'right',
    cellClassName: 'align-top whitespace-nowrap',
    render: (schedule) => {
      const amounts = depositScheduleAmounts(schedule);
      const next = depositScheduleNextInstallment(schedule);

      return (
        <div>
          {money(amounts.remainingMinor, schedule.currency, 'font-medium text-ink')}
          {next ? (
            <span className="mt-1 block text-[12px] leading-4 text-ink-muted">
              Next: {next.label}
            </span>
          ) : null}
        </div>
      );
    },
  },
  {
    key: 'balanceDueAt',
    header: 'Balance due',
    cellClassName: 'align-top whitespace-nowrap',
    render: (schedule) => (
      <span className="text-[13px] leading-[18px] text-ink-muted">
        {formatDepositScheduleDateTime(schedule.balanceDueAt)}
      </span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    cellClassName: 'align-top',
    render: (schedule) => (
      <DepositScheduleStatusBadge status={schedule.status} />
    ),
  },
  {
    key: 'open',
    header: 'Open',
    cellClassName: 'align-top',
    render: (schedule) =>
      schedule.id ? (
        <Link
          href={`/finance/deposit-schedules/${encodeURIComponent(
            schedule.id
          )}`}
          className="whitespace-nowrap text-[13px] font-medium text-ink underline underline-offset-4"
        >
          View schedule
        </Link>
      ) : (
        '—'
      ),
  },
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function DepositSchedulesPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [schedules, setSchedules] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [createdSchedule, setCreatedSchedule] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(DEPOSIT_SCHEDULE_PAGE_SIZE),
      });

      if (filters.status) params.set('status', filters.status);
      if (filters.booking) params.set('booking', filters.booking);
      if (filters.dueBefore) params.set('dueBefore', filters.dueBefore);

      try {
        const payload = await adminRequest(
          `/api/admin/deposit-schedules?${params.toString()}`,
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

        setSchedules(
          Array.isArray(payload?.schedules)
            ? payload.schedules.map(normalizeDepositSchedule)
            : []
        );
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
          depositScheduleErrorMessage(
            requestError,
            'We could not load deposit schedules. Please try again.'
          )
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, page, reloadKey, router]);

  const reload = () => setReloadKey((key) => key + 1);

  const clearFilters = () => {
    setPage(1);
    setFilters(EMPTY_FILTERS);
  };

  const handleFiltersChange = (nextFilters) => {
    setPage(1);
    setFilters(nextFilters);
  };

  const handleCreated = (schedule) => {
    setCreatedSchedule(schedule);
    setNotice('The deposit schedule has been created.');
    setPage(1);
    setReloadKey((key) => key + 1);
  };

  const hasFilters = Boolean(
    filters.status || filters.booking || filters.dueBefore
  );

  return (
    <AdminShell
      admin={admin}
      title="Deposit schedules"
      description="Split eligible bookings into a deposit and a balance due before departure."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={reload}
        >
          Refresh
        </Button>
      }
    >
      {notice ? (
        <InlineMessage tone="success">
          {notice}
          {createdSchedule?.id ? (
            <>
              {' '}
              <Link
                href={`/finance/deposit-schedules/${encodeURIComponent(
                  createdSchedule.id
                )}`}
                className="font-medium underline underline-offset-4"
              >
                View schedule
              </Link>
            </>
          ) : null}
        </InlineMessage>
      ) : null}

      <section
        className="admin-panel mt-4 p-5 sm:p-6"
        aria-labelledby="deposit-schedule-create-heading"
      >
        <p className="admin-eyebrow">New schedule</p>
        <h2
          id="deposit-schedule-create-heading"
          className="mt-1 text-lg font-semibold"
        >
          Create a deposit schedule
        </h2>
        <p className="mt-1 max-w-[720px] text-sm leading-[22px] text-ink-muted">
          The booking must be pending or confirmed, have no successful payment
          and have no active payment in progress. The API calculates the
          deposit and balance amounts from the booking total.
        </p>
        <div className="mt-5 max-w-[760px]">
          <DepositScheduleCreateForm onCreated={handleCreated} />
        </div>
      </section>

      <section
        className="admin-panel mt-6 p-5 sm:p-6"
        aria-labelledby="deposit-schedule-filter-heading"
      >
        <p className="admin-eyebrow">Filters</p>
        <h2
          id="deposit-schedule-filter-heading"
          className="mt-1 text-lg font-semibold"
        >
          Find a schedule
        </h2>
        <div className="mt-5">
          <DepositScheduleFilters
            value={filters}
            onChange={handleFiltersChange}
            onClear={clearFilters}
            disabled={status === 'loading'}
          />
        </div>
      </section>

      <div className="mt-6">
        <DataTable
          caption="Deposit schedules"
          columns={COLUMNS}
          rows={schedules}
          loading={status === 'loading'}
          loadingLabel="Loading deposit schedules…"
          loadingRows={5}
          error={status === 'error' ? error : ''}
          errorTitle="We could not load deposit schedules."
          onRetry={reload}
          empty={
            <EmptyState
              variant="inline"
              title={
                hasFilters
                  ? 'No deposit schedules match these filters.'
                  : 'No deposit schedules yet.'
              }
              description={
                hasFilters
                  ? 'Try another status, booking ID or due date.'
                  : 'Create a deposit schedule for an eligible booking using the form above.'
              }
              action={
                hasFilters ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </Button>
                ) : null
              }
            />
          }
          minWidthClass="min-w-[1480px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'deposit schedule' : 'deposit schedules'}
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
