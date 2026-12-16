/* eslint-disable @next/next/no-img-element -- remote/arbitrary image sources */
import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';
import ExperienceCard from '../common/ExperienceCard';

const AttractionMapSection = dynamic(() => import('./AttractionMapSection'), {
  ssr: false,
  loading: () => (
    <div
      className="mt-6 h-[380px] w-full animate-pulse rounded-2xl bg-[#efede6]"
      aria-hidden="true"
    />
  ),
});

export default function AttractionDetails({ attraction }) {
  const bounds = useMemo(() => {
    const highlightSpots = attraction.highlightSpots || [];
    if (!highlightSpots.length) return null;

    const coordinates = highlightSpots
      .filter((loc) => Array.isArray(loc.coordinates))
      .map((loc) => loc.coordinates);
    if (!coordinates.length) return null;
    const lngs = coordinates.map((coord) => coord[0]);
    const lats = coordinates.map((coord) => coord[1]);

    return [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ];
  }, [attraction.highlightSpots]);

  const tours = attraction.tours || [];

  return (
    <div className="space-y-14">
      <section
        id="about"
        aria-labelledby="about-heading"
        className="scroll-mt-36"
      >
        <h2 id="about-heading" className="text-2xl font-semibold tracking-[-0.03em]">
          About this place
        </h2>
        {attraction.summary ? (
          <p className="mt-4 text-xl leading-8 text-ink">{attraction.summary}</p>
        ) : null}
        {attraction.description ? (
          <div className="mt-5 max-w-2xl whitespace-pre-line text-[0.9375rem] leading-7 text-ink-soft">
            {attraction.description}
          </div>
        ) : null}
      </section>

      {(attraction.highlightSpots || []).length > 0 && (
        <section
          id="highlights"
          aria-labelledby="highlights-heading"
          className="scroll-mt-36 border-t border-[#ebe8e1] pt-12"
        >
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="eyebrow">Don&apos;t miss</p>
              <h2
                id="highlights-heading"
                className="mt-3 text-2xl font-semibold tracking-[-0.03em]"
              >
                Highlights
              </h2>
            </div>
          </div>

          <div className="mt-7 grid gap-6 sm:grid-cols-2">
            {attraction.highlightSpots.map((location, index) => (
              <article key={location.name || index}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#efede6]">
                  <img
                    src={location.image?.[0]?.url || '/images/big_five.png'}
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = '/images/big_five.png';
                    }}
                    alt={location.name || 'Highlight'}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <span className="badge-glass absolute left-4 top-4">
                    Highlight
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-medium tracking-[-0.02em]">
                  {location.name}
                </h3>
                {location.description ? (
                  <p className="mt-1.5 line-clamp-3 text-sm leading-6 text-ink-soft">
                    {location.description}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      )}

      <section
        id="location"
        aria-labelledby="location-heading"
        className="scroll-mt-36 border-t border-[#ebe8e1] pt-12"
      >
        <p className="eyebrow">Getting there</p>
        <h2 id="location-heading" className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
          Where you&apos;ll be
        </h2>
        <p className="mt-3 text-[0.9375rem] text-ink-soft">
          {attraction.location?.address ||
            attraction.destination?.name ||
            'Zimbabwe'}
        </p>
        <AttractionMapSection attraction={attraction} bounds={bounds} />
      </section>

      {tours.length > 0 && (
        <section
          id="tours"
          aria-labelledby="tours-here-heading"
          className="scroll-mt-36 border-t border-[#ebe8e1] pt-12"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Experiences here</p>
              <h2
                id="tours-here-heading"
                className="mt-3 text-2xl font-semibold tracking-[-0.03em]"
              >
                Tours at {attraction.attractionName}
              </h2>
            </div>
            <Link href="/tours" className="link-arrow">
              All tours
              <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-7 grid gap-6 sm:grid-cols-2">
            {tours.slice(0, 4).map((tour, index) => (
              <ExperienceCard
                key={tour.id}
                experience={tour}
                index={index}
                tag={tour.difficulty}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
