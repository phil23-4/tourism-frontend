import { useRouter } from 'next/router';
import { useState } from 'react';
import {
  CheckIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
} from '@headlessui/react';

const EXPERIENCE_OPTIONS = [
  { value: 'attractions', label: 'Attractions' },
  { value: 'tours', label: 'Tours & experiences' },
  { value: 'plan', label: 'Trip planning' },
];

function LocationIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <path
        d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="10" r="2.3" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function ExperienceIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="m14.8 9.2-1.5 4.1-4.1 1.5 1.5-4.1 4.1-1.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function HeroSelect({ ariaLabel, label, value, onChange, options, icon }) {
  const selected = options.find((option) => option.value === value) || options[0];

  return (
    <Listbox value={value} onChange={onChange}>
      <div className="relative min-w-0 flex-1">
        <ListboxButton
          type="button"
          aria-label={`${ariaLabel}: ${selected.label}`}
          className="flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-left transition hover:bg-[#f7f6f2] focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
        >
          {({ open }) => (
            <>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3f1eb] text-ink">
                {icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  {label}
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-ink">
                    {selected.label}
                  </span>
                  <ChevronDownIcon
                    className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 ${
                      open ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </span>
              </span>
            </>
          )}
        </ListboxButton>

        <ListboxOptions className="absolute bottom-full left-0 z-50 mb-3 max-h-72 w-full min-w-[15rem] overflow-y-auto rounded-2xl border border-[#ebe8e1] bg-white p-1.5 shadow-soft focus:outline-none">
          {options.map((option) => (
            <ListboxOption
              key={option.value === '' ? '__all__' : option.value}
              value={option.value}
              className={({ focus }) =>
                `flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  focus ? 'bg-[#f5f3ee] text-ink' : 'text-ink-soft'
                }`
              }
            >
              {({ selected: isSelected }) => (
                <>
                  <span
                    className={`truncate ${
                      isSelected ? 'font-medium text-ink' : ''
                    }`}
                  >
                    {option.label}
                  </span>
                  {isSelected ? (
                    <CheckIcon
                      className="h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                  ) : null}
                </>
              )}
            </ListboxOption>
          ))}
        </ListboxOptions>
      </div>
    </Listbox>
  );
}

/**
 * Wander-style search pill. Destination + experience type route into the
 * listing pages with the same query parameters those pages already support.
 */
export default function HeroSearch({ destinations = [] }) {
  const router = useRouter();
  const [destination, setDestination] = useState('');
  const [experience, setExperience] = useState('attractions');

  const destinationOptions = [
    { value: '', label: 'All of Zimbabwe' },
    ...destinations.map((item) => ({
      value: String(item.id),
      label: item.name,
    })),
  ];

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
      className="flex w-full flex-col rounded-2xl border border-[#e9e5dd] bg-white p-2 shadow-float sm:flex-row sm:items-center sm:rounded-full"
    >
      <HeroSelect
        ariaLabel="Destination"
        label="Where"
        value={destination}
        onChange={setDestination}
        options={destinationOptions}
        icon={<LocationIcon />}
      />

      <span className="mx-2 hidden h-9 w-px bg-[#ebe8e1] sm:block" aria-hidden="true" />

      <HeroSelect
        ariaLabel="What would you like to explore"
        label="What"
        value={experience}
        onChange={setExperience}
        options={EXPERIENCE_OPTIONS}
        icon={<ExperienceIcon />}
      />

      <button type="submit" className="btn-dark mt-1 h-12 shrink-0 px-7 sm:mt-0">
        <MagnifyingGlassIcon className="h-4 w-4" aria-hidden="true" />
        Search
      </button>
    </form>
  );
}
