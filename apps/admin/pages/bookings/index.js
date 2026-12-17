import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../components/AdminShell';
import BookingActions from '../../components/bookings/BookingActions';
import BookingStatusBadge, {
  BookingPaymentBadge,
} from '../../components/bookings/BookingStatusBadge';
import HoldCountdown from '../../components/bookings/HoldCountdown';
import {
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  InlineMessage,
  Money,
  Pagination,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import {
  BOOKING_PAGE_SIZE,
  BOOKING_PAYMENT_STATUSES,
  BOOKING_STATUSES,
  bookingActionSuccessMessage,
  bookingStatusLabel,
  bookingTravellerEmail,
  bookingTravellerName,
  formatBookingDate,
  getBookingReference,
  getBookingTour,
  paymentStatusLabel,
} from '../../lib/bookings';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  ...BOOKING_STATUSES.map((status) => ({
    value: status,
    label: bookingStatusLabel(status),
  })),
];

const PAYMENT_FILTERS = [
  { value: '', label: 'All' },
  ...BOOKING_PAYMENT_STATUSES.map((status) => ({
    value: status,
    label: paymentStatusLabel(status),
  })),
];

const DEFAULT_FILTERS = {
  status: 'pending',
  paymentStatus: '',
  from: '',
  to: '',
};

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function BookingsPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({
    field: 'departureDate',
    direction: 'asc',
  });
  const [bookings, setBookings] = useState([]);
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
        limit: String(BOOKING_PAGE_SIZE),
        sortBy: `${sort.field}:${sort.direction}`,
      });

      if (filters.status) params.set('status', filters.status);
      if (filters.paymentStatus) {
        params.set('paymentStatus', filters.paymentStatus);
      }
      if (filters.from) params.set('from', filters.from);
      if (filters.to) params.set('to', filters.to);

      try {
        const payload = await adminRequest(
          `/api/admin/bookings?${params.toString()}`,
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

        setBookings(Array.isArray(payload?.bookings) ? payload.bookings : []);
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
            'We could not load bookings. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, page, sort, reloadKey, router]);

  const updateFilters = (patch) => {
    setNotice('');
    setPage(1);
    setFilters((current) => ({ ...current, ...patch }));
  };

  const clearFilters = () => {
    setNotice('');
    setPage(1);
    setFilters({ status: '', paymentStatus: '', from: '', to: '' });
  };

  const handleUpdated = (updatedBooking, action) => {
    setNotice(bookingActionSuccessMessage(action));
    setReloadKey((key) => key + 1);
  };

  const columns = [
    {
      key: 'booking',
      header: 'Booking',
      cellClassName: 'align-top',
      render: (booking) => {
        const reference = getBookingReference(booking);
        const name = bookingTravellerName(booking.user);
        const email = bookingTravellerEmail(booking.user);

        return (
          <div className="min-w-[160px]">
            <Link
              href={`/bookings/${encodeURIComponent(booking.id)}`}
              className="font-medium text-ink underline-offset-4 hover:underline"
            >
              {reference || 'Booking'}
            </Link>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              {name || 'Traveller unavailable'}
              {email && email !== name ? ` · ${email}` : ''}
            </p>
          </div>
        );
      },
    },
    {
      key: 'tour',
      header: 'Tour',
      cellClassName: 'align-top',
      render: (booking) => {
        const tour = getBookingTour(booking);
        return (
          <span className="font-medium text-ink">
            {tour?.name || 'Tour unavailable'}
          </span>
        );
      },
    },
    {
      key: 'departureDate',
      header: 'Departure',
      sortable: true,
      sortField: 'departureDate',
      cellClassName: 'align-top',
      render: (booking) => (
        <div className="min-w-[140px]">
          <p className="font-medium text-ink">
            {formatBookingDate(booking.departureDate) || 'Date not set'}
          </p>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            {booking.partySize}{' '}
            {Number(booking.partySize) === 1 ? 'person' : 'people'}
          </p>
        </div>
      ),
    },
    {
      key: 'totalPriceMinor',
      header: 'Total',
      align: 'right',
      sortable: true,
      sortField: 'totalPriceMinor',
      cellClassName: 'align-top font-medium text-ink',
      render: (booking) => (
        <Money
          amount={booking.totalPriceMinor}
          currency={booking.currency || 'USD'}
          minor
        />
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (booking) => (
        <div className="min-w-[150px] space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <BookingStatusBadge status={booking.status} />
            <BookingPaymentBadge status={booking.paymentStatus} />
          </div>
          <HoldCountdown booking={booking} />
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cellClassName: 'align-top',
      render: (booking) => (
        <BookingActions booking={booking} onUpdated={handleUpdated} />
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Bookings"
      description="Confirm, complete and follow up on traveller bookings."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={() => {
            setNotice('');
            setReloadKey((key) => key + 1);
          }}
        >
          Refresh
        </Button>
      }
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="admin-panel p-5 sm:p-6">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Booking status
            </p>
            <FilterChips
              label="Filter bookings by booking status"
              options={STATUS_FILTERS}
              value={filters.status}
              onChange={(value) => updateFilters({ status: value })}
            />
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-soft">
              Payment status
            </p>
            <FilterChips
              label="Filter bookings by payment status"
              options={PAYMENT_FILTERS}
              value={filters.paymentStatus}
              onChange={(value) => updateFilters({ paymentStatus: value })}
            />
          </div>
        </div>

        <div className="mt-5 grid max-w-xl gap-4 sm:grid-cols-2">
          <FormField id="bookings-from" label="Departure from" optional>
            {({ id }) => (
              <input
                id={id}
                type="date"
                value={filters.from}
                onChange={(event) =>
                  updateFilters({ from: event.target.value })
                }
                className="admin-field"
              />
            )}
          </FormField>
          <FormField id="bookings-to" label="Departure to" optional>
            {({ id }) => (
              <input
                id={id}
                type="date"
                value={filters.to}
                onChange={(event) => updateFilters({ to: event.target.value })}
                className="admin-field"
              />
            )}
          </FormField>
        </div>

        <div className="mt-4">
          <Button variant="soft" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </div>

      <div className="mt-6">
        <DataTable
          caption="Bookings"
          columns={columns}
          rows={bookings}
          loading={status === 'loading'}
          loadingLabel="Loading bookings…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load bookings."
          onRetry={() => {
            setNotice('');
            setReloadKey((key) => key + 1);
          }}
          empty={
            <EmptyState
              variant="inline"
              title="No bookings match these filters."
              description="Try a different booking status, payment status or departure date range."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          sortField={sort.field}
          sortDirection={sort.direction}
          onSortChange={(field, direction) => {
            setNotice('');
            setPage(1);
            setSort({ field, direction });
          }}
          minWidthClass="min-w-[1180px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'booking' : 'bookings'}
          </p>
          {totalPages > 1 ? (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(nextPage) => {
                setNotice('');
                setPage(nextPage);
              }}
            />
          ) : null}
        </div>
      ) : null}
    </AdminShell>
  );
}
