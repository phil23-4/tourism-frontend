import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Pagination from '../Pagination';
import BookingCard from './BookingCard';
import AdminBookingActions from './AdminBookingActions';
import { clientRequest } from '../../lib/client-request';
import { BOOKING_STATUSES, bookingStatusLabel } from '../../lib/bookings';

const FILTERS = [
  { value: '', label: 'All' },
  ...BOOKING_STATUSES.map((status) => ({
    value: status,
    label: bookingStatusLabel(status),
  })),
];

export default function AdminBookingQueue() {
  const router = useRouter();
  const [filter, setFilter] = useState('pending');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState('loading');
  const [bookings, setBookings] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const params = new URLSearchParams({
          page: String(page),
        });
        if (filter) params.set('status', filter);

        const payload = await clientRequest(
          `/api/bookings?${params.toString()}`
        );

        if (!active) return;

        const nextTotalPages = Math.max(1, Number(payload?.totalPages) || 1);

        if (page > nextTotalPages) {
          setPage(nextTotalPages);
          return;
        }

        setBookings(payload?.bookings || []);
        setTotalPages(nextTotalPages);
        setTotalResults(Number(payload?.totalResults) || 0);
        setStatus('ready');
      } catch (requestError) {
        if (!active) return;

        if (requestError?.status === 401) {
          router.replace('/login?next=%2Fadmin%2Fbookings');
          return;
        }

        if (requestError?.status === 403) {
          router.replace('/profile');
          return;
        }

        setError(requestError.message || 'We could not load the booking queue.');
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [filter, page, reloadKey, router]);

  const handleUpdated = () => {
    setNotice('The booking has been updated.');
    setReloadKey((key) => key + 1);
  };

  return (
    <div>
      <div className="rounded-2xl border border-[#f0d6d1] bg-[#fdf8f6] p-4">
        <p className="text-sm leading-6 text-ink-soft">
          No payment is collected online yet. Confirm a booking only after
          payment or other arrangements have been agreed with the traveller.
        </p>
      </div>

      <div
        className="mt-5 flex flex-wrap gap-2"
        role="group"
        aria-label="Filter bookings by status"
      >
        {FILTERS.map((item) => {
          const active = filter === item.value;
          return (
            <button
              key={item.value || 'all'}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setPage(1);
                setNotice('');
                setFilter(item.value);
              }}
              className={`rounded-full border px-3.5 py-2 text-xs font-medium transition ${
                active
                  ? 'border-ink bg-ink text-white'
                  : 'border-[#dedad2] bg-white text-ink-soft hover:border-ink hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {notice ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-5 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark"
        >
          {notice}
        </p>
      ) : null}

      <div className="mt-5">
        {status === 'loading' ? (
          <div role="status" aria-live="polite" className="space-y-4">
            <p className="sr-only">Loading bookings…</p>
            {[0, 1].map((index) => (
              <div
                key={index}
                className="rounded-3xl border border-[#ebe8e1] bg-white p-6"
              >
                <div className="h-3 w-28 animate-pulse rounded-full bg-[#eeeae2]" />
                <div className="mt-4 h-6 w-56 animate-pulse rounded-full bg-[#f3f1eb]" />
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <div className="h-4 w-28 animate-pulse rounded-full bg-[#f3f1eb]" />
                  <div className="h-4 w-28 animate-pulse rounded-full bg-[#f3f1eb]" />
                  <div className="h-4 w-28 animate-pulse rounded-full bg-[#f3f1eb]" />
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {status === 'error' ? (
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
        ) : null}

        {status === 'ready' && bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d8d3ca] bg-[#fbfaf7] px-6 py-12 text-center">
            <p className="text-sm text-ink-muted">
              No bookings match this filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setPage(1);
                setFilter('');
              }}
              className="btn-outline btn-sm mt-5"
            >
              Show all bookings
            </button>
          </div>
        ) : null}

        {status === 'ready' && bookings.length > 0 ? (
          <>
            <p className="mb-4 text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
              {totalResults} {totalResults === 1 ? 'booking' : 'bookings'}
            </p>
            <div className="space-y-5">
              {bookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  showTraveler
                >
                  <AdminBookingActions
                    booking={booking}
                    onUpdated={handleUpdated}
                  />
                </BookingCard>
              ))}
            </div>
          </>
        ) : null}
      </div>

      {status === 'ready' && totalPages > 1 ? (
        <div className="mt-8">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(nextPage) => {
              setNotice('');
              setPage(nextPage);
            }}
          />
        </div>
      ) : null}

      <p className="mt-6 text-sm text-ink-muted">
        Need a booking reference?{' '}
        <Link href="/contact" className="font-medium text-ink underline-offset-4 hover:underline">
          Contact the team
        </Link>
        .
      </p>
    </div>
  );
}
