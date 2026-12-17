/* eslint-disable @next/next/no-img-element -- saved thumbnails may come from any API host */
import Link from 'next/link';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import AccountNav from '../components/account/AccountNav';
import { useSaved } from '../hooks/useSaved';
import { useSavedPlans } from '../hooks/useSavedPlans';
import { savedTypeLabel } from '../lib/saved';
import { INTEREST_TAGS, PACE_OPTIONS, buildPlanQuery } from '../lib/planner';
import {
  ArrowRightIcon,
  BookmarkIcon,
  HeartIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import Spinner from '../components/common/Spinner';

function planDetails(form = {}) {
  const days = Number(form.days) || 0;
  const pace =
    PACE_OPTIONS.find((option) => option.id === form.pace)?.label || 'Balanced';
  const interests = INTEREST_TAGS.filter((tag) =>
    (form.interests || []).includes(tag.id)
  ).map((tag) => tag.label);
  const budget = form.budget ? `Budget $${form.budget} pp` : null;

  return [
    `${days} ${days === 1 ? 'day' : 'days'}`,
    `${pace} pace`,
    ...interests,
    budget,
  ]
    .filter(Boolean)
    .join(' · ');
}

function savedOn(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function Saved() {
  const { saved, toggle, loaded } = useSaved();
  const { plans, remove, loaded: plansLoaded } = useSavedPlans();

  return (
    <Layout>
      <Seo
        title="Your wishlist and trip plans"
        description="Attractions, tours, experiences and trip plans you have saved in this browser."
        noindex
      />

      <div className="pt-[72px]">
        <AccountNav />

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
            Saved items and trip plans live in this browser. They stay here
            when you close the tab, but they are not shared across devices.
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

          <section
            id="plans"
            aria-labelledby="saved-plans-heading"
            className="mt-16 scroll-mt-24 border-t border-[#ebe8e1] pt-12"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Your plans</p>
                <h2 id="saved-plans-heading" className="title-lg mt-3">
                  Saved trip plans
                </h2>
              </div>
              <Link href="/plan" className="btn-outline">
                Build a new plan
              </Link>
            </div>
            <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft">
              Plans you save from the trip planner appear here. They stay in
              this browser and are not shared across devices.
            </p>

            {!plansLoaded ? (
              <div
                role="status"
                aria-live="polite"
                className="mt-10 flex items-center justify-center gap-3 rounded-[2rem] border border-[#ebe8e1] bg-white px-6 py-12 text-sm text-ink-muted"
              >
                <Spinner className="h-5 w-5 text-ink" />
                Loading your saved plans…
              </div>
            ) : plans.length === 0 ? (
              <div className="mt-10 rounded-[2rem] bg-[#f7f6f2] px-6 py-14 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-ink shadow-sm">
                  <BookmarkIcon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-2xl font-semibold tracking-[-0.03em]">
                  No saved plans yet
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">
                  Build a day-by-day itinerary with the trip planner, then use
                  “Save plan” to keep it here.
                </p>
                <Link href="/plan" className="btn-dark mt-6">
                  Open the trip planner
                </Link>
              </div>
            ) : (
              <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {plans.map((plan) => {
                  const created = savedOn(plan.createdAt);

                  return (
                    <li
                      key={plan.id}
                      className="flex flex-col rounded-2xl border border-[#ebe8e1] bg-white p-5"
                    >
                      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                        {created ? `Saved ${created}` : 'Saved plan'}
                      </p>
                      <h3 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-ink">
                        {plan.name}
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-6 text-ink-muted">
                        {planDetails(plan.form)}
                      </p>
                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <Link
                          href={{ pathname: '/plan', query: buildPlanQuery(plan.form) }}
                          className="btn-dark btn-sm"
                        >
                          Open plan
                          <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => remove(plan.id)}
                          aria-label={`Remove ${plan.name} from saved plans`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
                        >
                          <TrashIcon className="h-4 w-4" aria-hidden="true" />
                          Remove
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </Layout>
  );
}
