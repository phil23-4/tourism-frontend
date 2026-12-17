import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  ArrowRightIcon,
  BookmarkIcon,
  CheckIcon,
  InformationCircleIcon,
  MapPinIcon,
  ShareIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import EditorialHero from '../components/common/EditorialHero';
import SubNav from '../components/common/SubNav';
import SaveButton from '../components/common/SaveButton';
import { useSavedPlans } from '../hooks/useSavedPlans';
import { PLAN_LINKS } from '../lib/section-nav';
import { loadAttraction, loadDestinations, loadTours } from '../lib/data';
import {
  DEFAULT_PLAN_FORM,
  INTEREST_TAGS,
  MAX_DAYS,
  MIN_DAYS,
  PACE_OPTIONS,
  buildPlanQuery,
  parsePlanQuery,
  planTrip,
} from '../lib/planner';

export async function getStaticProps() {
  try {
    const [attractionData, tourData, destinations] = await Promise.all([
      loadAttraction(),
      loadTours(),
      loadDestinations(),
    ]);

    return {
      props: {
        catalogue: {
          attractions: attractionData.attractions || [],
          tours: tourData.tours || [],
          destinations: destinations || [],
        },
      },
      revalidate: 300,
    };
  } catch (error) {
    console.error('Error loading planner catalogue:', error);
    return {
      props: {
        catalogue: { attractions: [], tours: [], destinations: [] },
      },
      revalidate: 300,
    };
  }
}

function wishlistItemFor(item) {
  return {
    type: item.type === 'tour' ? 'tour' : 'attraction',
    id: item.id,
    title: item.title,
    subtitle: item.category || '',
    url: item.url,
    image: item.image || null,
  };
}

function planTitle(result) {
  const destinationName = result.input.destination?.name || 'Zimbabwe';
  return `${result.input.days}-day ${destinationName} plan`;
}

function formFromResult(result) {
  return {
    days: String(result.input.days),
    destination: result.input.destination?.slug || 'any',
    pace: result.input.pace,
    interests: result.input.interests,
    budget: result.input.budget === null ? '' : String(result.input.budget),
  };
}

function shareUrlForResult(result) {
  if (typeof window === 'undefined') return '';

  const query = new URLSearchParams(buildPlanQuery(formFromResult(result))).toString();
  return `${window.location.origin}/plan?${query}`;
}

function PlannerItem({ item }) {
  const isTour = item.type === 'tour';
  const durationLabel = `${item.durationDays} ${item.durationDays === 1 ? 'day' : 'days'}`;

  return (
    <li className="flex flex-col gap-4 sm:flex-row">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-2xl bg-[#efede6] sm:h-24 sm:w-36">
        <Image
          src={item.image || '/images/hero.svg'}
          alt={item.title}
          fill
          sizes="(max-width: 640px) 100vw, 144px"
          className="object-cover"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            {isTour ? 'Tour' : 'Attraction'} · {item.category}
          </span>
          {item.partCount > 1 ? (
            <span className="rounded-full bg-[#f3f1eb] px-2.5 py-1 text-[0.6875rem] font-medium text-ink-soft">
              Day {item.partIndex} of {item.partCount}
            </span>
          ) : null}
        </div>

        <Link
          href={item.url}
          className="mt-1 block text-lg font-semibold tracking-[-0.02em] text-ink underline-offset-4 hover:underline"
        >
          {item.title}
        </Link>

        {item.summary ? (
          <p className="mt-1 line-clamp-2 text-sm leading-6 text-ink-soft">{item.summary}</p>
        ) : null}

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
          {isTour ? <span>{durationLabel}</span> : null}
          <span>{item.priceLabel}</span>
          {item.difficulty ? (
            <span className="capitalize">{item.difficulty}</span>
          ) : null}
          {item.matchedInterests?.length > 0 ? (
            <span>Matches {item.matchedInterests.join(', ')}</span>
          ) : null}
        </div>

        <div className="mt-3">
          <SaveButton item={wishlistItemFor(item)} variant="pill" />
        </div>
      </div>
    </li>
  );
}

function ContinuationItem({ item }) {
  return (
    <li>
      <Link
        href={item.url}
        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f7f6f2] px-4 py-3 text-sm transition hover:bg-[#efede6]"
      >
        <span className="flex items-center gap-2 font-medium text-ink">
          <span className="rounded-full bg-white px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">
            Day {item.partIndex} of {item.partCount}
          </span>
          {item.title}
        </span>
        <ArrowRightIcon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
      </Link>
    </li>
  );
}

function PlanResult({ result, saved, onSavePlan, onSharePlan, statusMessage }) {
  const title = planTitle(result);
  const interestCopy =
    result.selectedInterestLabels.length > 0
      ? ` Built around ${result.selectedInterestLabels.join(', ').toLowerCase()}.`
      : ' Ordered by visitor rating.';

  if (result.days.length === 0) {
    return (
      <section
        id="plan-results"
        aria-labelledby="plan-results-heading"
        className="rounded-[2rem] border border-dashed border-[#dcd8d0] bg-[#f7f6f2] p-7 sm:p-9"
      >
        <p className="eyebrow">Your itinerary</p>
        <h2 id="plan-results-heading" className="title-lg mt-3">
          We could not build that plan yet.
        </h2>
        <ul className="mt-5 space-y-2 text-sm leading-6 text-ink-soft">
          {result.notes.map((note) => (
            <li key={note} className="flex gap-2">
              <InformationCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
        <Link href="/contact" className="btn-dark mt-7">
          Ask the tourism team
          <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    );
  }

  return (
    <section id="plan-results" aria-labelledby="plan-results-heading">
      <div className="rounded-[2rem] bg-[#f7f6f2] p-6 sm:p-8">
        <p className="eyebrow">Your itinerary</p>
        <h2 id="plan-results-heading" tabIndex={-1} className="title-lg mt-3 outline-none">
          {title}
        </h2>
        <p className="mt-3 max-w-2xl text-base leading-7 text-ink-soft">
          A day-by-day route built from places and tours in our catalogue.
          {interestCopy}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {saved ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[0.8125rem] font-medium text-ink">
              <CheckIcon className="h-4 w-4 text-accent" aria-hidden="true" />
              Plan saved
            </span>
          ) : (
            <button type="button" onClick={onSavePlan} className="btn-dark">
              <BookmarkIcon className="h-4 w-4" aria-hidden="true" />
              Save plan
            </button>
          )}
          <button type="button" onClick={onSharePlan} className="btn-outline">
            <ShareIcon className="h-4 w-4" aria-hidden="true" />
            Share plan
          </button>
          {saved ? (
            <Link href="/saved#plans" className="link-arrow">
              View saved plans
              <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
        <p
          role="status"
          aria-live="polite"
          className="mt-2 min-h-[1rem] text-xs text-ink-muted"
        >
          {statusMessage}
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-[#e3dfd7] sm:grid-cols-4">
          <div className="bg-white px-4 py-4">
            <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Days
            </dt>
            <dd className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-ink">
              {result.input.days}
            </dd>
          </div>
          <div className="bg-white px-4 py-4">
            <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Experiences
            </dt>
            <dd className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-ink">
              {result.uniqueActivities}
            </dd>
          </div>
          <div className="bg-white px-4 py-4">
            <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Bases
            </dt>
            <dd className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-ink">
              {result.bases.length}
            </dd>
          </div>
          <div className="bg-white px-4 py-4">
            <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Tours total
            </dt>
            <dd className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-ink">
              ${result.estimatedTourCost}
              <span className="ml-1 text-xs font-normal text-ink-muted">pp</span>
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
          <MapPinIcon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          {result.bases.map((base, index) => (
            <span key={base.id} className="inline-flex items-center gap-2">
              {index > 0 ? (
                <ArrowRightIcon className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              ) : null}
              <span>
                {base.name}{' '}
                <span className="text-ink-muted">
                  ({base.days} {base.days === 1 ? 'day' : 'days'})
                </span>
              </span>
            </span>
          ))}
        </div>

        <ul className="mt-6 space-y-2 border-t border-black/10 pt-5 text-xs leading-5 text-ink-muted">
          {result.notes.map((note) => (
            <li key={note} className="flex gap-2">
              <InformationCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </div>

      <ol className="mt-6 space-y-4">
        {result.days.map((dayPlan) => (
          <li
            key={dayPlan.day}
            className="rounded-[1.75rem] border border-[#ebe8e1] bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xl font-semibold tracking-[-0.02em] text-ink">
                Day {dayPlan.day}
              </h3>
              <p className="text-sm text-ink-muted">{dayPlan.destination.name}</p>
            </div>

            {dayPlan.free ? (
              <p className="mt-4 rounded-2xl bg-[#f7f6f2] px-4 py-3 text-sm leading-6 text-ink-soft">
                Free day — explore at your own pace, or ask the tourism team to
                fill it with something extra.
              </p>
            ) : (
              <ul className="mt-4 space-y-5">
                {dayPlan.items.map((item) =>
                  item.partCount > 1 && item.partIndex > 1 ? (
                    <ContinuationItem key={`${item.key}-${item.partIndex}`} item={item} />
                  ) : (
                    <PlannerItem key={`${item.key}-${item.partIndex}`} item={item} />
                  )
                )}
              </ul>
            )}
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] border border-[#ebe8e1] bg-white p-6">
        <div>
          <p className="font-medium text-ink">Want a human to check dates and availability?</p>
          <p className="mt-1 text-sm leading-6 text-ink-muted">
            Send this plan to the tourism team and they will put you in touch
            with a local operator.
          </p>
        </div>
        <Link href="/contact" className="btn-dark">
          Talk to the tourism team
          <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

function PlannerEmptyState() {
  return (
    <section className="rounded-[2rem] border border-dashed border-[#dcd8d0] bg-[#f7f6f2] p-7 sm:p-9">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-ink shadow-sm">
        <SparklesIcon className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-2xl font-semibold tracking-[-0.03em] text-ink">
        How the planner works
      </h2>
      <ol className="mt-4 space-y-3 text-sm leading-6 text-ink-soft">
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
            1
          </span>
          <span>Tell us how many days you have, where you want to go and what you love.</span>
        </li>
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
            2
          </span>
          <span>
            We score real attractions and tours from our catalogue against your
            interests and pace.
          </span>
        </li>
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
            3
          </span>
          <span>
            You get a day-by-day plan with links to every place, ready to save
            to your wishlist.
          </span>
        </li>
      </ol>
      <p className="mt-5 text-xs leading-5 text-ink-muted">
        No account needed. The planner is deterministic: the same choices
        always produce the same plan, and every stop comes from the catalogue —
        nothing is invented.
      </p>
    </section>
  );
}

export default function Plan({ catalogue }) {
  const router = useRouter();
  const { save, isSaved } = useSavedPlans();
  const [form, setForm] = useState(DEFAULT_PLAN_FORM);
  const [result, setResult] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');
  const [shareStatus, setShareStatus] = useState('');

  const destinations = useMemo(
    () =>
      [...(catalogue.destinations || [])].sort((a, b) =>
        a.name === b.name ? 0 : a.name < b.name ? -1 : 1
      ),
    [catalogue.destinations]
  );
  const hasCatalogue =
    (catalogue.attractions?.length || 0) + (catalogue.tours?.length || 0) > 0;
  const selectedPace = PACE_OPTIONS.find((option) => option.id === form.pace) || PACE_OPTIONS[1];

  useEffect(() => {
    if (!router.isReady) return;

    const hasPlanQuery = ['days', 'destination', 'pace', 'interests', 'budget'].some(
      (key) => router.query[key] !== undefined
    );
    if (!hasPlanQuery) return;

    const next = parsePlanQuery(router.query);
    const chosen = destinations.find(
      (destination) =>
        destination.slug === next.destination ||
        String(destination.id) === String(next.destination) ||
        destination.name.toLowerCase() === next.destination.toLowerCase()
    );
    next.destination = chosen ? chosen.slug || chosen.id : 'any';
    setForm(next);
    setResult(planTrip(next, catalogue));
    setSaveStatus('');
    setShareStatus('');
  }, [router.isReady, router.query, catalogue, destinations]);

  const update = (patch) => setForm((current) => ({ ...current, ...patch }));
  const toggleInterest = (id) =>
    setForm((current) => ({
      ...current,
      interests: current.interests.includes(id)
        ? current.interests.filter((entry) => entry !== id)
        : [...current.interests, id],
    }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!hasCatalogue) return;

    const nextResult = planTrip(form, catalogue);
    setResult(nextResult);
    setSaveStatus('');
    setShareStatus('');

    const nextForm = {
      days: String(nextResult.input.days),
      destination: nextResult.input.destination?.slug || 'any',
      pace: nextResult.input.pace,
      interests: nextResult.input.interests,
      budget:
        nextResult.input.budget === null ? '' : String(nextResult.input.budget),
    };
    setForm(nextForm);

    router.replace(
      { pathname: '/plan', query: buildPlanQuery(nextForm) },
      undefined,
      { shallow: true, scroll: false }
    );
  };

  const currentPlanSaved =
    result && result.days.length > 0 ? isSaved(formFromResult(result)) : false;

  const handleSavePlan = () => {
    if (!result || result.days.length === 0) return;

    const outcome = save(formFromResult(result), { name: planTitle(result) });
    setShareStatus('');
    if (!outcome.saved) {
      setSaveStatus('Could not save this plan in this browser.');
      return;
    }
    setSaveStatus(
      outcome.alreadySaved ? 'This plan is already saved.' : 'Plan saved in this browser.'
    );
  };

  const handleSharePlan = async () => {
    if (!result || result.days.length === 0) return;

    const url = shareUrlForResult(result);
    const title = planTitle(result);
    setSaveStatus('');

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title,
          text: `My ${title} — built with the Visit Zimbabwe trip planner.`,
          url,
        });
        setShareStatus('Plan shared.');
        return;
      }
    } catch (error) {
      if (error?.name === 'AbortError') return;
      // Fall back to copying when the native share sheet is unavailable.
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setShareStatus('Link copied to clipboard.');
        return;
      }

      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      setShareStatus(
        copied
          ? 'Link copied to clipboard.'
          : 'Could not copy the link. Please copy it from the address bar.'
      );
    } catch {
      setShareStatus('Could not copy the link. Please copy it from the address bar.');
    }
  };

  return (
    <Layout>
      <Seo
        title="Trip planner"
        description="Build a day-by-day Zimbabwe itinerary from real attractions, tours and destinations. Choose your days, interests, pace and budget."
      />

      <div className="pt-[72px]">
        <EditorialHero
          eyebrow="Trip planner"
          title="A plan built from real places."
          description="Tell us how long you have, where you want to go and what you love. We will turn our attractions and tours into a day-by-day itinerary — no guesswork and no invented stops."
          image="/images/plan/airport-wing.jpg"
          imageAlt="An aircraft wing above clouds at sunrise"
        >
          <a href="#planner" className="btn-dark">
            Build my plan
          </a>
          <Link href="/getting-here" className="btn-outline">
            First, how to get here
          </Link>
        </EditorialHero>

        <SubNav label="Plan your trip" links={PLAN_LINKS} activeHref="/plan" />

        <section id="planner" className="scroll-mt-24 bg-white">
          <div className="wrap py-10 lg:py-16">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-12">
              <form
                onSubmit={handleSubmit}
                className="self-start rounded-[2rem] border border-[#ebe8e1] bg-white p-6 sm:p-8 lg:sticky lg:top-24"
              >
                <p className="eyebrow">Your choices</p>
                <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-ink">
                  Shape your trip
                </h2>

                {!hasCatalogue ? (
                  <p
                    role="alert"
                    className="mt-5 rounded-2xl bg-[#fdf3e7] px-4 py-3 text-sm leading-6 text-[#8a4b12]"
                  >
                    The catalogue is unavailable right now, so the planner
                    cannot build an itinerary. Please try again shortly or
                    contact the tourism team.
                  </p>
                ) : null}

                <div className="mt-6 space-y-6">
                  <div>
                    <label htmlFor="plan-days" className="label">
                      Days
                    </label>
                    <input
                      id="plan-days"
                      name="days"
                      type="number"
                      min={MIN_DAYS}
                      max={MAX_DAYS}
                      inputMode="numeric"
                      value={form.days}
                      onChange={(event) => update({ days: event.target.value })}
                      className="field"
                      required
                    />
                    <p className="mt-2 text-xs text-ink-muted">
                      From {MIN_DAYS} to {MAX_DAYS} days.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="plan-destination" className="label">
                      Destination
                    </label>
                    <select
                      id="plan-destination"
                      name="destination"
                      value={form.destination}
                      onChange={(event) => update({ destination: event.target.value })}
                      className="field"
                    >
                      <option value="any">All of Zimbabwe</option>
                      {destinations.map((destination) => (
                        <option key={destination.id} value={destination.slug || destination.id}>
                          {destination.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <fieldset>
                    <legend className="label">Pace</legend>
                    <div className="flex flex-wrap gap-2">
                      {PACE_OPTIONS.map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={form.pace === option.id}
                          onClick={() => update({ pace: option.id })}
                          className={`chip ${form.pace === option.id ? 'chip-active' : ''}`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-ink-muted">{selectedPace.hint}</p>
                  </fieldset>

                  <fieldset>
                    <legend className="label">Interests</legend>
                    <div className="flex flex-wrap gap-2">
                      {INTEREST_TAGS.map((tag) => (
                        <label
                          key={tag.id}
                          className={`chip cursor-pointer focus-within:ring-2 focus-within:ring-ink focus-within:ring-offset-2 ${
                            form.interests.includes(tag.id) ? 'chip-active' : ''
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={form.interests.includes(tag.id)}
                            onChange={() => toggleInterest(tag.id)}
                          />
                          {tag.label}
                        </label>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-ink-muted">
                      Pick as many as you like — they shape the order and mix of
                      places.
                    </p>
                  </fieldset>

                  <div>
                    <label htmlFor="plan-budget" className="label">
                      Budget per person (USD){' '}
                      <span className="font-normal text-ink-muted">optional</span>
                    </label>
                    <input
                      id="plan-budget"
                      name="budget"
                      type="number"
                      min="0"
                      step="50"
                      inputMode="decimal"
                      placeholder="No limit"
                      value={form.budget}
                      onChange={(event) => update({ budget: event.target.value })}
                      className="field"
                    />
                    <p className="mt-2 text-xs text-ink-muted">
                      Applied to guide prices for tours. Attraction entry fees
                      are not included.
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-dark mt-7 w-full"
                  disabled={!hasCatalogue}
                >
                  <SparklesIcon className="h-4 w-4" aria-hidden="true" />
                  Build my plan
                </button>
                <p className="mt-3 text-center text-xs leading-5 text-ink-muted">
                  Build a plan, then save it to your{' '}
                  <Link
                    href="/saved#plans"
                    className="underline underline-offset-2 hover:text-ink"
                  >
                    wishlist
                  </Link>{' '}
                  or share its link.
                </p>
              </form>

              <div aria-live="polite">
                {result ? (
                  <PlanResult
                    result={result}
                    saved={currentPlanSaved}
                    onSavePlan={handleSavePlan}
                    onSharePlan={handleSharePlan}
                    statusMessage={saveStatus || shareStatus}
                  />
                ) : (
                  <PlannerEmptyState />
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
