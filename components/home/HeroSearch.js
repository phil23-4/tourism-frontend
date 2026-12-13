import { useRouter } from 'next/router';
import { useState } from 'react';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';

const EXPERIENCE_OPTIONS = [
  { value: 'attractions', label: 'Attractions' },
  { value: 'tours', label: 'Tours & experiences' },
  { value: 'plan', label: 'Trip planning' },
];

/**
 * Wander-style search pill. Destination + experience type route into the
 * listing pages with the same query parameters those pages already support.
 */
export default function HeroSearch({ destinations = [] }) {
  const router = useRouter();
  const [destination, setDestination] = useState('');
  const [experience, setExperience] = useState('attractions');

  const onSubmit = (event) => {
    event.preventDefault();

    if (experience === 'plan') {
      router.push('/getting-here');
      return;
    }

    if (experience === 'tours') {
      router.push('/tours');
      return;
    }

    const params = new URLSearchParams();
    if (destination) params.set('region', destination);
    router.push(`/attractions${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className="flex w-full flex-col overflow-hidden rounded-2xl border border-[#e9e5dd] bg-white p-2 shadow-float sm:rounded-full sm:flex-row sm:items-center"
    >
      <label className="sr-only" htmlFor="hero-destination">
        Destination
      </label>
      <div className="flex min-w-0 flex-1 items-center gap-3 rounded-full px-4 py-2.5 transition hover:bg-[#f7f6f2]">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3f1eb] text-ink">
          <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
            <path
              d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <circle cx="12" cy="10" r="2.3" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <span className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Where
          </span>
          <select
            id="hero-destination"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            className="w-full cursor-pointer appearance-none truncate border-0 bg-transparent p-0 text-sm font-medium text-ink focus:outline-none focus:ring-0"
          >
            <option value="">All of Zimbabwe</option>
            {destinations.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <span className="mx-2 hidden h-9 w-px bg-[#ebe8e1] sm:block" aria-hidden="true" />

      <div className="flex min-w-0 flex-1 items-center gap-3 rounded-full px-4 py-2.5 transition hover:bg-[#f7f6f2]">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3f1eb] text-ink">
          <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
            <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.6" />
            <path d="m14.8 9.2-1.5 4.1-4.1 1.5 1.5-4.1 4.1-1.5Z" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <span className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            What
          </span>
          <select
            value={experience}
            onChange={(event) => setExperience(event.target.value)}
            className="w-full cursor-pointer appearance-none truncate border-0 bg-transparent p-0 text-sm font-medium text-ink focus:outline-none focus:ring-0"
            aria-label="What would you like to explore"
          >
            {EXPERIENCE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button type="submit" className="btn-dark mt-1 h-12 shrink-0 px-7 sm:mt-0">
        <MagnifyingGlassIcon className="h-4 w-4" aria-hidden="true" />
        Search
      </button>
    </form>
  );
}
