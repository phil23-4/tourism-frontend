/* eslint-disable @next/next/no-img-element -- search thumbnails may come from any API-listed host */
import { Fragment, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Dialog, Combobox, Transition } from '@headlessui/react';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import Spinner from './Spinner';

const EMPTY_RESULTS = { attractions: [], tours: [], destinations: [] };

const POPULAR = [
  { label: 'Victoria Falls', href: '/attractions/victoria-falls' },
  { label: 'Hwange National Park', href: '/attractions/hwange-main-camp' },
  { label: 'Browse all tours', href: '/tours' },
];

function ResultGroup({ title, items }) {
  if (!items.length) return null;

  return (
    <div className="py-2">
      <p className="px-3 pb-1.5 pt-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">
        {title}
      </p>
      {items.map((item) => (
        <Combobox.Option
          key={`${item.type}-${item.id || item.url}`}
          value={item}
          className={({ focus }) =>
            `flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${
              focus ? 'bg-[#f3f1eb]' : ''
            }`
          }
        >
          {({ focus }) => (
            <>
              {item.image ? (
                <img
                  src={item.image}
                  alt=""
                  className="h-11 w-11 rounded-xl object-cover"
                  loading="lazy"
                />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f1efe9] text-xs uppercase text-ink-muted">
                  {item.type[0]}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span
                  className={`block truncate text-sm font-medium ${
                    focus ? 'text-ink' : 'text-ink'
                  }`}
                >
                  {item.title}
                </span>
                <span className="block truncate text-xs text-ink-muted">
                  {item.subtitle}
                </span>
              </span>
            </>
          )}
        </Combobox.Option>
      ))}
    </div>
  );
}

export default function SearchDialog({ open, onClose }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(EMPTY_RESULTS);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(EMPTY_RESULTS);
      setLoading(false);
      return undefined;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        const payload = await response.json();
        setResults(payload || EMPTY_RESULTS);
      } catch (error) {
        if (error.name !== 'AbortError') setResults(EMPTY_RESULTS);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  const hasResults =
    results.attractions.length + results.tours.length + results.destinations.length > 0;

  const close = () => {
    onClose();
    setQuery('');
  };

  const handleSelect = (item) => {
    if (!item) return;
    close();
    router.push(item.url);
  };

  return (
    <Transition.Root show={open} as={Fragment}>
      <Dialog as="div" className="relative z-[250]" onClose={close}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" aria-hidden="true" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto p-4 pt-20 sm:pt-28">
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0 scale-95"
            enterTo="opacity-100 scale-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100 scale-100"
            leaveTo="opacity-0 scale-95"
          >
            <Dialog.Panel className="mx-auto w-full max-w-xl overflow-hidden rounded-3xl border border-[#e9e5dd] bg-white shadow-soft">
              <Combobox value={null} onChange={handleSelect}>
                <div className="flex items-center gap-3 border-b border-[#ebe8e1] px-5">
                  <MagnifyingGlassIcon
                    className="h-5 w-5 shrink-0 text-ink-muted"
                    aria-hidden="true"
                  />
                  <Combobox.Input
                    autoFocus
                    type="text"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search attractions, tours, destinations…"
                    className="w-full border-0 bg-transparent py-5 text-base text-ink placeholder:text-ink-muted focus:outline-none focus:ring-0"
                    aria-label="Search"
                  />
                  <button
                    type="button"
                    onClick={close}
                    className="rounded-full p-1.5 text-ink-muted transition hover:bg-[#f1efe9] hover:text-ink"
                  >
                    <span className="sr-only">Close search</span>
                    <XMarkIcon className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <div
                  className="max-h-[60vh] overflow-y-auto p-2"
                  aria-busy={loading}
                >
                  {query.trim().length < 2 ? (
                    <div className="p-3">
                      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                        Popular searches
                      </p>
                      <ul className="mt-2 space-y-1">
                        {POPULAR.map((item) => (
                          <li key={item.href}>
                            <button
                              type="button"
                              onClick={() => {
                                close();
                                router.push(item.href);
                              }}
                              className="w-full rounded-xl px-3 py-2.5 text-left text-sm text-ink-soft transition hover:bg-[#f3f1eb] hover:text-ink"
                            >
                              {item.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : loading ? (
                    <p
                      role="status"
                      aria-live="polite"
                      className="flex items-center justify-center gap-2 px-3 py-8 text-center text-sm text-ink-muted"
                    >
                      <Spinner />
                      Searching…
                    </p>
                  ) : !hasResults ? (
                    <p className="px-3 py-8 text-center text-sm text-ink-muted">
                      No matches for “{query.trim()}”. Try a destination, attraction
                      or tour name.
                    </p>
                  ) : (
                    <Combobox.Options static>
                      <ResultGroup title="Attractions" items={results.attractions} />
                      <ResultGroup title="Tours" items={results.tours} />
                      <ResultGroup title="Destinations" items={results.destinations} />
                    </Combobox.Options>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-[#ebe8e1] px-5 py-3 text-xs text-ink-muted">
                  <span>
                    Press{' '}
                    <kbd className="rounded border border-[#e3dfd7] px-1.5 py-0.5">Esc</kbd> to
                    close
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      router.push(`/attractions?q=${encodeURIComponent(query.trim())}`);
                    }}
                    className="font-medium text-ink underline-offset-2 hover:underline"
                  >
                    Search all attractions
                  </button>
                </div>
              </Combobox>
            </Dialog.Panel>
          </Transition.Child>
        </div>
      </Dialog>
    </Transition.Root>
  );
}
