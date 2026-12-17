/* eslint-disable @next/next/no-img-element -- saved thumbnails may come from any API host */
import Link from 'next/link';
import {
  ArrowUpRightIcon,
  HeartIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useSaved } from '../../hooks/useSaved';
import { savedTypeLabel } from '../../lib/saved';
import Spinner from '../common/Spinner';

export default function WishlistSummary() {
  const { saved, toggle, loaded } = useSaved();
  const countLabel = loaded
    ? `${saved.length} saved ${saved.length === 1 ? 'item' : 'items'}`
    : 'Your saved items';

  return (
    <section
      aria-labelledby="wishlist-summary-heading"
      className="rounded-3xl border border-[#ebe8e1] bg-white p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Wishlist</p>
          <h2
            id="wishlist-summary-heading"
            className="mt-2 text-lg font-semibold tracking-[-0.02em]"
          >
            {countLabel}
          </h2>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
          <HeartIcon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>

      {loaded && saved.length > 0 ? (
        <>
          <ul className="mt-5 space-y-3">
            {saved.slice(0, 3).map((item) => (
              <li key={`${item.type}-${item.url}`} className="flex items-center gap-3">
                <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#efede6]">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="block h-full w-full map-fallback" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <Link
                    href={item.url}
                    className="block truncate text-sm font-medium text-ink transition hover:text-accent"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                    {savedTypeLabel(item.type)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggle(item)}
                  aria-label={`Remove ${item.title} from wishlist`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-[#f5f3ee] hover:text-ink"
                >
                  <XMarkIcon className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>

          {saved.length > 3 ? (
            <p className="mt-3 text-xs text-ink-muted">
              +{saved.length - 3} more saved
            </p>
          ) : null}

          <Link
            href="/saved"
            className="link-arrow mt-5 text-[0.8125rem]"
          >
            View your wishlist
            <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
          </Link>
        </>
      ) : null}

      {loaded && saved.length === 0 ? (
        <>
          <p className="mt-3 text-sm leading-6 text-ink-muted">
            Nothing saved yet. Tap the heart on an attraction, tour or
            experience to add it here.
          </p>
          <Link
            href="/attractions"
            className="link-arrow mt-4 text-[0.8125rem]"
          >
            Find places to save
            <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
          </Link>
        </>
      ) : null}

      {!loaded ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-3 flex items-center gap-2 text-sm text-ink-muted"
        >
          <Spinner />
          Loading your wishlist…
        </p>
      ) : null}
    </section>
  );
}
