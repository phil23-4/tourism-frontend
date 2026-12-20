import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Pagination from '../Pagination';
import BookingCard from '../bookings/BookingCard';
import CancelBookingButton from '../bookings/CancelBookingButton';
import { clientRequest } from '../../lib/client-request';
import {
  sessionNoticeFromError,
  signInPath,
} from '../../lib/session-notice';

export default function BookingHistory() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState('loading');
  const [bookings, setBookings] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await clientRequest(
          `/api/bookings?page=${encodeURIComponent(page)}`
        );

        if (!active) return;

        const nextTotalPages = Math.max(1, Number(payload?.totalPages) || 1);

        if (page > nextTotalPages) {
          setPage(nextTotalPages);
          return;
        }

        setBookings(payload?.bookings || []);
        setTotalPages(nextTotalPages);
        setStatus('ready');
      } catch (requestError) {
        if (!active) return;

        if (requestError?.status === 401) {
          router.replace(
            signInPath(
              '/account/bookings',
              sessionNoticeFromError(requestError)
            )
          );
          return;
        }

        setError(requestError.message || 'We could not load your bookings.');
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [page, reloadKey, router]);

  const handleCanceled = (updatedBooking) => {
    setBookings((current) =>
      current.map((booking) =>
        booking.id === updatedBooking.id ? updatedBooking : booking
      )
    );
    setNotice('Your booking has been cancelled.');
  };

  if (status === 'loading') {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <p className="sr-only">Loading your bookings…</p>
        {[0, 1].map((index) => (
          <div
            key={index}
            className="rounded-3xl border border-[#ebe8e1] bg-white p-6"
          >
            <div className="h-3 w-24 animate-pulse rounded-full bg-[#eeeae2]" />
            <div className="mt-4 h-6 w-48 animate-pulse rounded-full bg-[#f3f1eb]" />
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="h-4 w-28 animate-pulse rounded-full bg-[#f3f1eb]" />
              <div className="h-4 w-28 animate-pulse rounded-full bg-[#f3f1eb]" />
              <div className="h-4 w-28 animate-pulse rounded-full bg-[#f3f1eb]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div role="alert" className="rounded-2xl border border-[#f0d6d1] bg-[#fdf5f3] p-5">
        <p className="text-sm leading-6 text-ink-soft">{error}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="btn-dark btn-sm"
          >
            Try again
          </button>
          <Link href="/tours" className="btn-outline btn-sm">
            Explore tours
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {notice ? (
        <p
          role="status"
          aria-live="polite"
          className="mb-5 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark"
        >
          {notice}
        </p>
      ) : null}

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d8d3ca] bg-[#fbfaf7] px-6 py-12 text-center">
          <p className="text-sm text-ink-muted">
            You have not booked a tour yet. Browse upcoming departures and reserve
            your places.
          </p>
          <Link href="/tours" className="btn-dark btn-sm mt-5">
            Explore tours
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking}>
              <CancelBookingButton
                booking={booking}
                onCanceled={handleCanceled}
              />
            </BookingCard>
          ))}
        </div>
      )}

      {totalPages > 1 ? (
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
    </div>
  );
}
