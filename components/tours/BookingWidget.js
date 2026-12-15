import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import BookingInquiryForm from './BookingInquiryForm';
import { useAuth } from '../../hooks/useAuth';
import { clientRequest } from '../../lib/client-request';
import { getTourPricing } from '../../lib/pricing';
import { formatMajorAmount } from '../../lib/money';
import {
  findDeparture,
  formatBookingDate,
  getPartySizeLimit,
  upcomingAvailability,
  validateBookingRequest,
} from '../../lib/bookings';

export default function BookingWidget({ tour }) {
  const router = useRouter();
  const fieldId = useId();
  const { user, ready } = useAuth();
  const [availability, setAvailability] = useState([]);
  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedDate, setSelectedDate] = useState('');
  const [partySize, setPartySize] = useState('2');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadAvailability() {
      setStatus('loading');
      setLoadError('');

      try {
        const payload = await clientRequest(
          `/api/tours/${encodeURIComponent(tour.id)}/availability`
        );

        if (!active) return;

        const upcoming = upcomingAvailability(payload?.availability || []);
        setAvailability(upcoming);
        setSelectedDate((current) => {
          const currentDeparture = upcoming.find(
            (item) => item.departureDate === current && item.remaining > 0
          );
          if (currentDeparture) return current;

          return (
            upcoming.find((item) => item.remaining > 0)?.departureDate || ''
          );
        });
        setStatus('ready');
      } catch (error) {
        if (!active) return;
        setAvailability([]);
        setSelectedDate('');
        setStatus('error');
        setLoadError(
          error.message || 'We could not load availability for this tour.'
        );
      }
    }

    loadAvailability();

    return () => {
      active = false;
    };
  }, [tour.id, reloadKey]);

  const selectedDeparture = findDeparture(availability, selectedDate);
  const partyLimit = getPartySizeLimit(selectedDeparture, tour.maxGroupSize);

  useEffect(() => {
    if (!selectedDeparture || partyLimit < 1) return;

    setPartySize((current) => {
      const numeric = Number(current);
      const value = Number.isInteger(numeric) ? numeric : 1;
      return String(Math.min(Math.max(1, value), partyLimit));
    });
  }, [selectedDeparture, partyLimit]);

  const pricing = getTourPricing(tour);
  const currency = selectedDeparture?.currency || tour.currency || 'USD';
  const partyNumber = Number(partySize) || 0;
  const displayedParty = partyNumber > 0 ? partyNumber : 1;
  const total =
    pricing.current != null && partyNumber > 0
      ? pricing.current * partyNumber
      : null;

  const signInHref = `/login?next=${encodeURIComponent(
    `/tours/${tour.slug}#booking`
  )}`;
  const hasAvailableDeparture = availability.some((item) => item.remaining > 0);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    if (!selectedDeparture) {
      setSubmitError('Choose a departure date.');
      return;
    }

    if (partyLimit < 1) {
      setSubmitError('This departure is sold out.');
      return;
    }

    const validation = validateBookingRequest({
      tour: tour.id,
      departureDate: selectedDate,
      partySize,
      notes,
    });

    if (!validation.valid) {
      setSubmitError(Object.values(validation.errors)[0]);
      return;
    }

    if (validation.value.partySize > partyLimit) {
      setSubmitError(
        `This departure has space for at most ${partyLimit} travellers.`
      );
      return;
    }

    if (pricing.current == null) {
      setSubmitError('This tour does not have a published price yet.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');

    try {
      const payload = await clientRequest('/api/bookings', {
        method: 'POST',
        body: validation.value,
      });
      await router.push(
        `/account/bookings/${encodeURIComponent(payload.booking.id)}?created=1`
      );
    } catch (error) {
      if (error?.status === 401) {
        router.push(signInHref);
        return;
      }

      setSubmitError(error.message);

      if (
        ['BOOKING_SOLD_OUT', 'BOOKING_CAPACITY_EXCEEDED'].includes(
          error.errorCode
        )
      ) {
        setReloadKey((key) => key + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'loading') {
    return (
      <div role="status" aria-live="polite" className="mt-5 space-y-3">
        <p className="sr-only">Loading departure availability…</p>
        <div className="h-14 animate-pulse rounded-xl bg-[#f3f1eb]" />
        <div className="h-14 animate-pulse rounded-xl bg-[#f3f1eb]" />
        <div className="h-12 w-36 animate-pulse rounded-xl bg-[#f3f1eb]" />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="mt-5 rounded-2xl border border-[#f0d6d1] bg-[#fdf5f3] p-5">
        <p role="alert" className="text-sm leading-6 text-ink-soft">
          {loadError}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="btn-dark btn-sm"
          >
            Try again
          </button>
          <Link href="/contact" className="btn-outline btn-sm">
            Contact the team
          </Link>
        </div>
      </div>
    );
  }

  if (availability.length === 0) {
    return (
      <div className="mt-5">
        <p className="mb-5 text-sm leading-6 text-ink-soft">
          There are no upcoming departures listed for this tour, but our team can
          still check a date for you.
        </p>
        <BookingInquiryForm tour={tour} />
      </div>
    );
  }

  return (
    <div className="mt-5">
      <form onSubmit={handleSubmit} noValidate>
        <fieldset>
          <legend className="label">Choose a departure</legend>
          <div className="mt-2 space-y-2">
            {availability.map((item) => {
              const soldOut = item.remaining <= 0;
              const selected = selectedDate === item.departureDate;
              const low = !soldOut && item.remaining <= 3;

              return (
                <label
                  key={item.departureDate}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition ${
                    soldOut
                      ? 'cursor-not-allowed border-[#ebe8e1] bg-[#fbfaf8] opacity-65'
                      : selected
                        ? 'cursor-pointer border-ink bg-[#fbfaf8]'
                        : 'cursor-pointer border-[#dedad2] bg-white hover:border-[#b8b2a6]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <input
                      type="radio"
                      name={`departure-${fieldId}`}
                      value={item.departureDate}
                      checked={selected}
                      disabled={soldOut}
                      onChange={() => {
                        setSelectedDate(item.departureDate);
                        setSubmitError('');
                      }}
                      className="h-4 w-4 shrink-0 text-accent focus:ring-accent"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-ink">
                        {formatBookingDate(item.departureDate)}
                      </span>
                      <span
                        className={`block text-xs ${
                          soldOut || low ? 'text-[#8a4b12]' : 'text-ink-muted'
                        }`}
                      >
                        {soldOut
                          ? 'Sold out'
                          : low
                            ? `Only ${item.remaining} places left`
                            : `${item.remaining} places available`}
                      </span>
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {availability.length > 0 && !hasAvailableDeparture ? (
          <div className="mt-5 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-4">
            <p className="text-sm leading-6 text-ink-soft">
              All listed departures are sold out. Send us an enquiry and we can
              look for an alternative.
            </p>
            <Link href="/contact" className="btn-dark btn-sm mt-4">
              Contact the team
            </Link>
          </div>
        ) : !ready ? (
          <p role="status" className="mt-5 text-sm text-ink-muted">
            Checking your account…
          </p>
        ) : !user ? (
          <div className="mt-6 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-5">
            <p className="text-sm font-semibold text-ink">
              Sign in to reserve your places.
            </p>
            <p className="mt-1 text-sm leading-6 text-ink-soft">
              You need an account to create and manage a booking.
            </p>
            <Link href={signInHref} className="btn-accent mt-4 w-full">
              Sign in to book
            </Link>
          </div>
        ) : selectedDeparture ? (
          <>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor={`${fieldId}-party`} className="label">
                  Travellers
                </label>
                <input
                  id={`${fieldId}-party`}
                  name="partySize"
                  type="number"
                  min="1"
                  max={partyLimit}
                  step="1"
                  inputMode="numeric"
                  value={partySize}
                  onChange={(event) => {
                    setPartySize(event.target.value);
                    setSubmitError('');
                  }}
                  aria-describedby={`${fieldId}-party-hint`}
                  className="field"
                  required
                />
                <p id={`${fieldId}-party-hint`} className="mt-2 text-xs leading-5 text-ink-muted">
                  Up to {partyLimit} {partyLimit === 1 ? 'traveller' : 'travellers'} on this departure.
                </p>
              </div>

              <div className="rounded-xl bg-[#f7f6f2] p-4">
                <div className="flex items-center justify-between gap-3 text-sm text-ink-soft">
                  <span>
                    {displayedParty}{' '}
                    {displayedParty === 1 ? 'traveller' : 'travellers'}
                  </span>
                  <span>{formatMajorAmount(pricing.current, currency)} each</span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3 border-t border-[#e7e2d9] pt-2 text-sm font-semibold text-ink">
                  <span>Total</span>
                  <span>{total != null ? formatMajorAmount(total, currency) : 'On request'}</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-ink-muted">
                  No payment is collected online yet.
                </p>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor={`${fieldId}-notes`} className="label">
                Anything else?{' '}
                <span className="font-normal text-ink-muted">(optional)</span>
              </label>
              <textarea
                id={`${fieldId}-notes`}
                name="notes"
                rows="3"
                maxLength="1000"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="field resize-y"
                placeholder="Accessibility needs, dietary requirements or questions…"
              />
            </div>

            <div className="mt-6">
              <button
                type="submit"
                className="btn-accent w-full"
                disabled={submitting || partyLimit < 1}
              >
                {submitting ? 'Reserving places…' : 'Reserve places'}
              </button>
            </div>
          </>
        ) : null}

        {submitError ? (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {submitError}
          </p>
        ) : null}

        <p className="mt-4 text-xs leading-5 text-ink-muted">
          Submitting a booking holds your places temporarily while our team
          confirms it by email. By continuing you agree to our{' '}
          <Link href="/terms" className="underline underline-offset-2">
            terms
          </Link>
          .
        </p>
      </form>

      {ready && user ? (
        <p className="mt-5 text-sm text-ink-muted">
          Already booked?{' '}
          <Link
            href="/account/bookings"
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            View your bookings
          </Link>
        </p>
      ) : null}
    </div>
  );
}
