/* eslint-disable @next/next/no-img-element -- saved thumbnails may come from any API host */
import Link from 'next/link';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import { useSaved } from '../hooks/useSaved';
import { savedTypeLabel } from '../lib/saved';
import { HeartIcon, XMarkIcon } from '@heroicons/react/24/outline';
import Spinner from '../components/common/Spinner';

export default function Saved() {
  const { saved, toggle, loaded } = useSaved();

  return (
    <Layout>
      <Seo
        title="Your wishlist"
        description="Attractions, tours and experiences you have added to your wishlist in this browser."
        noindex
      />

      <div className="pt-[72px]">
        <div className="wrap py-14 lg:py-20">
          <p className="eyebrow">Saved for later</p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <h1 className="display-sm">Your wishlist</h1>
            {saved.length > 0 && (
              <p className="pb-2 text-sm text-ink-muted">
                {saved.length} {saved.length === 1 ? 'item' : 'items'} saved
              </p>
            )}
          </div>
          <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft">
            Saved items live in this browser. They stay here when you close the
            tab, but they are not shared across devices.
          </p>

          {!loaded ? (
            <div
              role="status"
              aria-live="polite"
              className="mt-12 flex items-center justify-center gap-3 rounded-[2rem] border border-[#ebe8e1] bg-white px-6 py-16 text-sm text-ink-muted"
            >
              <Spinner className="h-5 w-5 text-ink" />
              Loading your wishlist…
            </div>
          ) : saved.length === 0 ? (
            <div className="mt-12 rounded-[2rem] bg-[#f7f6f2] px-6 py-20 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-ink shadow-sm">
                <HeartIcon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-6 text-2xl font-semibold tracking-[-0.03em]">
                Your wishlist is empty
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">
                Use the heart icon on an attraction, tour or experience card —
                or the “Save” button on its page — to build your wishlist, then
                come back here to compare your ideas.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/attractions" className="btn-dark">
                  Browse attractions
                </Link>
                <Link href="/tours" className="btn-outline">
                  Browse tours
                </Link>
              </div>
            </div>
          ) : (
            <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {saved.map((item) => (
                <li
                  key={`${item.type}-${item.url}`}
                  className="group overflow-hidden rounded-2xl border border-[#ebe8e1] bg-white"
                >
                  <div className="relative h-48 overflow-hidden bg-[#efede6]">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt=""
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                    ) : (
                      <div className="h-full w-full map-fallback" />
                    )}
                    <button
                      type="button"
                      onClick={() => toggle(item)}
                      aria-label={`Remove ${item.title} from your wishlist`}
                      className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition hover:bg-white"
                    >
                      <XMarkIcon className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="p-5">
                    <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      {savedTypeLabel(item.type)}
                    </p>
                    <h2 className="mt-1.5 text-lg font-medium tracking-[-0.02em]">
                      <Link href={item.url} className="hover:underline">
                        {item.title}
                      </Link>
                    </h2>
                    {item.subtitle && (
                      <p className="mt-1 text-sm text-ink-muted">{item.subtitle}</p>
                    )}
                    <div className="mt-4">
                      <Link href={item.url} className="link-arrow text-[0.8125rem]">
                        View details
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Layout>
  );
}
