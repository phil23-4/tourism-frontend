/* eslint-disable @next/next/no-img-element -- search thumbnails may come from any API-listed host */
import { Fragment, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Dialog, Combobox, Transition } from '@headlessui/react';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';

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
      <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
        {title}
      </p>
      {items.map((item) => (
        <Combobox.Option
          key={`${item.type}-${item.id || item.url}`}
          value={item}
          className={({ focus }) =>
            `flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${
              focus ? 'bg-white/10' : ''
            }`
          }
        >
          {({ focus }) => (
            <>
              {item.image ? (
                <img
                  src={item.image}
                  alt=""
                  className="h-10 w-10 rounded-lg object-cover"
                  loading="lazy"
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-xs uppercase text-gray-400">
                  {item.type[0]}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span
                  className={`block truncate text-sm ${
                    focus ? 'text-white' : 'text-gray-100'
                  }`}
                >
                  {item.title}
                </span>
                <span className="block truncate text-xs text-gray-400">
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
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" aria-hidden="true" />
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
            <Dialog.Panel className="mx-auto w-full max-w-xl overflow-hidden rounded-2xl border border-neutral-700 bg-neutral-900 shadow-2xl">
              <Combobox value={null} onChange={handleSelect}>
                <div className="flex items-center gap-3 border-b border-neutral-800 px-4">
                  <MagnifyingGlassIcon
                    className="h-5 w-5 shrink-0 text-gray-400"
                    aria-hidden="true"
                  />
                  <Combobox.Input
                    autoFocus
                    type="text"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search attractions, tours, destinations…"
                    className="w-full border-0 bg-transparent py-4 text-base text-white placeholder:text-gray-500 focus:outline-none focus:ring-0"
                    aria-label="Search"
                  />
                  <button
                    type="button"
                    onClick={close}
                    className="rounded-md p-1 text-gray-400 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
                  >
                    <span className="sr-only">Close search</span>
                    <XMarkIcon className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <div className="max-h-[60vh] overflow-y-auto p-2">
                  {query.trim().length < 2 ? (
                    <div className="p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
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
                              className="w-full rounded-lg px-3 py-2 text-left text-sm text-gray-200 hover:bg-white/10"
                            >
                              {item.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : loading ? (
                    <p className="px-3 py-8 text-center text-sm text-gray-400">
                      Searching…
                    </p>
                  ) : !hasResults ? (
                    <p className="px-3 py-8 text-center text-sm text-gray-400">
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

                <div className="flex items-center justify-between border-t border-neutral-800 px-4 py-3 text-xs text-gray-500">
                  <span>
                    Press{' '}
                    <kbd className="rounded border border-neutral-700 px-1">Esc</kbd> to
                    close
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      router.push(`/attractions?q=${encodeURIComponent(query.trim())}`);
                    }}
                    className="font-medium text-yellow-500 hover:underline"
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
