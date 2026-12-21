import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from '@headlessui/react';
import {
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { Button, InlineMessage, Spinner } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  SEARCH_FETCH_LIMIT,
  SEARCH_MIN_QUERY_LENGTH,
  searchResultHref,
} from '../../lib/search';

const QUICK_SECTIONS = [
  {
    label: 'Operations',
    links: [
      { label: 'Overview', href: '/' },
      { label: 'Bookings', href: '/bookings' },
      { label: 'Reviews', href: '/reviews' },
      { label: 'People', href: '/people' },
    ],
  },
  {
    label: 'Content',
    links: [
      { label: 'Destinations', href: '/content/destinations' },
      { label: 'Attractions', href: '/content/attractions' },
      { label: 'Tours', href: '/content/tours' },
    ],
  },
  {
    label: 'Finance',
    links: [
      { label: 'Payments', href: '/finance/payments' },
      { label: 'Payouts', href: '/finance/payouts' },
      { label: 'Payout accounts', href: '/finance/payout-accounts' },
      { label: 'Ledger', href: '/finance/ledger' },
    ],
  },
  {
    label: 'Recovery & audit',
    links: [
      { label: 'Restore requests', href: '/recovery/restore-requests' },
      { label: 'Deleted records', href: '/recovery/deleted' },
      { label: 'Audit log', href: '/recovery/audit' },
    ],
  },
  {
    label: 'Workspace',
    links: [{ label: 'Settings', href: '/settings' }],
  },
];

const QUICK_LINKS = QUICK_SECTIONS.flatMap((section) => section.links);

export default function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [groups, setGroups] = useState([]);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchVersion, setSearchVersion] = useState(0);
  const trimmedQuery = query.trim();
  const isSearchable = trimmedQuery.length >= SEARCH_MIN_QUERY_LENGTH;
  const showQuickLinks = !isSearchable && trimmedQuery.length === 0;
  const resultItems = isSearchable && status === 'ready'
    ? groups.flatMap((group) =>
        group.results.map((result) => ({
          ...result,
          href: result.href || searchResultHref(result.type, result.id),
        }))
      )
    : [];
  const navigableItems = isSearchable
    ? resultItems
    : showQuickLinks
      ? QUICK_LINKS
      : [];
  const activeItem = navigableItems[activeIndex];
  const resultIndexByKey = new Map(
    resultItems.map((item, index) => [
      `${item.type}:${item.id}`,
      index,
    ])
  );
  const quickIndexByHref = new Map(
    QUICK_LINKS.map((item, index) => [item.href, index])
  );

  const openDialog = () => {
    setQuery('');
    setGroups([]);
    setStatus('idle');
    setError('');
    setActiveIndex(0);
    setOpen(true);
  };

  const closeDialog = () => {
    setOpen(false);
  };

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault();
        setQuery('');
        setGroups([]);
        setStatus('idle');
        setError('');
        setActiveIndex(0);
        setOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [router.asPath]);

  useEffect(() => {
    if (!open) return undefined;

    if (!isSearchable) {
      setGroups([]);
      setStatus('idle');
      setError('');
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();

    setStatus('loading');
    setError('');

    const timer = setTimeout(async () => {
      try {
        const payload = await adminRequest(
          `/api/admin/search?q=${encodeURIComponent(trimmedQuery)}`,
          { signal: controller.signal }
        );

        if (cancelled) return;

        setGroups(Array.isArray(payload?.groups) ? payload.groups : []);
        setActiveIndex(0);
        setStatus('ready');
      } catch (requestError) {
        if (cancelled || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setGroups([]);
        setError(
          requestError?.message ||
            'We could not search the admin workspace. Please try again.'
        );
        setStatus('error');
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [isSearchable, open, router, searchVersion, trimmedQuery]);

  useEffect(() => {
    if (!open) return;

    const element = document.querySelector(
      `[data-search-index="${activeIndex}"]`
    );

    if (element && typeof element.scrollIntoView === 'function') {
      element.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open]);

  const updateQuery = (value) => {
    setQuery(value);
    setActiveIndex(0);
  };

  const navigate = (href) => {
    setOpen(false);
    router.push(href);
  };

  const handleInputKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      if (navigableItems.length === 0) return;
      event.preventDefault();
      setActiveIndex((index) =>
        Math.min(index + 1, navigableItems.length - 1)
      );
      return;
    }

    if (event.key === 'ArrowUp') {
      if (navigableItems.length === 0) return;
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
      return;
    }

    if (event.key === 'Enter' && activeItem?.href) {
      event.preventDefault();
      navigate(activeItem.href);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        aria-label="Open admin search"
        className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-paper px-3 text-sm text-ink-soft transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
      >
        <MagnifyingGlassIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden xl:inline">Search</span>
        <kbd className="hidden rounded-md border border-line-soft bg-surface-raised px-1.5 py-0.5 text-[11px] leading-none text-ink-muted lg:inline">
          Ctrl K
        </kbd>
      </button>

      <Dialog
        open={open}
        onClose={closeDialog}
        className="relative z-[120]"
      >
        <DialogBackdrop
          transition
          className="fixed inset-0 bg-ink/30 transition-opacity duration-200 data-[closed]:opacity-0"
        />

        <div className="fixed inset-0 flex items-start justify-center p-4 sm:p-6">
          <DialogPanel
            transition
            className="mt-[6vh] flex max-h-[84vh] w-full max-w-[680px] flex-col overflow-hidden rounded-3xl border border-line-soft bg-paper shadow-soft transition duration-200 data-[closed]:translate-y-3 data-[closed]:opacity-0"
          >
            <DialogTitle className="sr-only">
              Search the admin workspace
            </DialogTitle>

            <div className="flex items-center gap-3 border-b border-line-soft px-4 py-3 sm:px-5">
              <MagnifyingGlassIcon
                className="h-5 w-5 shrink-0 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(event) => updateQuery(event.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Search people, bookings, reviews, content, payments and payouts…"
                aria-label="Search the admin workspace"
                className="h-11 min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-0"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={closeDialog}
                aria-label="Close search"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <XMarkIcon className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {!isSearchable ? (
                <div>
                  {trimmedQuery ? (
                    <p className="px-3 py-2 text-[13px] leading-[18px] text-ink-muted">
                      Type at least {SEARCH_MIN_QUERY_LENGTH} characters to
                      search records.
                    </p>
                  ) : null}
                  {showQuickLinks
                    ? QUICK_SECTIONS.map((section) => (
                    <div key={section.label} className="mb-2 last:mb-0">
                      <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        {section.label}
                      </p>
                      <ul>
                        {section.links.map((link) => {
                          const index = quickIndexByHref.get(link.href);
                          const active = index === activeIndex;

                          return (
                            <li key={link.href}>
                              <Link
                                href={link.href}
                                data-search-index={index}
                                onClick={closeDialog}
                                onMouseEnter={() => setActiveIndex(index)}
                                className={`block rounded-xl px-3 py-2 text-sm text-ink transition-colors ${
                                  active ? 'bg-surface-muted' : ''
                                }`}
                              >
                                {link.label}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                      ))
                    : null}
                </div>
              ) : status === 'loading' ? (
                <div
                  role="status"
                  className="flex items-center gap-2 px-3 py-4 text-sm text-ink-muted"
                >
                  <Spinner className="h-4 w-4" />
                  Searching…
                </div>
              ) : status === 'error' ? (
                <div className="p-2">
                  <InlineMessage tone="error">{error}</InlineMessage>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-3"
                    onClick={() => setSearchVersion((version) => version + 1)}
                  >
                    Try again
                  </Button>
                </div>
              ) : groups.length === 0 ? (
                <div className="px-3 py-6 text-center">
                  <p className="text-sm font-medium text-ink">
                    No matches for “{trimmedQuery}”.
                  </p>
                  <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                    Try a name, email, reference, tour or destination.
                  </p>
                </div>
              ) : (
                <div>
                  {groups.map((group) => (
                    <div key={group.type} className="mb-2 last:mb-0">
                      <div className="flex items-center justify-between px-3 py-2">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                          {group.label}
                        </p>
                        <span className="text-[11px] tabular-nums text-ink-muted">
                          {group.total}
                        </span>
                      </div>
                      <ul>
                        {group.results.map((result) => {
                          const key = `${result.type}:${result.id}`;
                          const href = searchResultHref(
                            result.type,
                            result.id
                          );
                          const index = resultIndexByKey.get(key);
                          const active = index === activeIndex;

                          if (!href) return null;

                          return (
                            <li key={key}>
                              <Link
                                href={href}
                                data-search-index={index}
                                onClick={closeDialog}
                                onMouseEnter={() => setActiveIndex(index)}
                                className={`block rounded-xl px-3 py-2 transition-colors ${
                                  active ? 'bg-surface-muted' : ''
                                }`}
                              >
                                <span className="block truncate text-sm font-medium text-ink">
                                  {result.title}
                                </span>
                                {result.subtitle ? (
                                  <span className="mt-0.5 block truncate text-[13px] leading-[18px] text-ink-muted">
                                    {result.subtitle}
                                  </span>
                                ) : null}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-soft px-4 py-2 text-[11px] leading-[16px] text-ink-muted">
              <span>
                Searches up to {SEARCH_FETCH_LIMIT} records per workspace.
              </span>
              <span className="hidden sm:inline">
                ↑↓ to navigate · Enter to open · Esc to close
              </span>
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </>
  );
}
