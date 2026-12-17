import { useMemo } from 'react';
import PhotoGrid from '../common/PhotoGrid';
import dynamic from 'next/dynamic';
import TourGuidesInfo from './TourGuidesInfo';
import { collectImageUrls } from '../../lib/images';

const TourMapSection = dynamic(() => import('./TourMapSection'), {
  ssr: false,
  loading: () => (
    <div
      className="mt-6 h-[380px] w-full animate-pulse rounded-2xl bg-[#efede6]"
      aria-hidden="true"
    />
  ),
});

export default function TourDetails({ tour }) {
  const bounds = useMemo(() => {
    if (!tour.locations?.length) return null;

    const coordinates = (tour.locations || [])
      .filter((loc) => Array.isArray(loc.coordinates))
      .map((loc) => loc.coordinates);
    if (!coordinates.length) return null;
    const lngs = coordinates.map((coord) => coord[0]);
    const lats = coordinates.map((coord) => coord[1]);

    return [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ];
  }, [tour.locations]);

  const mediaImages = collectImageUrls(tour.mainImage, tour.images);

  return (
    <div className="space-y-14">
      <section
        id="overview"
        aria-labelledby="tour-about-heading"
        className="scroll-mt-36"
      >
        <h2 id="tour-about-heading" className="text-2xl font-semibold tracking-[-0.03em]">
          About this experience
        </h2>
        {tour.summary ? (
          <p className="mt-4 text-xl leading-8 text-ink">{tour.summary}</p>
        ) : null}
        {tour.description ? (
          <div className="mt-5 max-w-2xl whitespace-pre-line text-[0.9375rem] leading-7 text-ink-soft">
            {tour.description}
          </div>
        ) : null}
      </section>

      {(tour.locations || []).length > 0 && (
        <section
          id="itinerary"
          aria-labelledby="itinerary-heading"
          className="scroll-mt-36 border-t border-[#ebe8e1] pt-12"
        >
          <p className="eyebrow">Day by day</p>
          <h2 id="itinerary-heading" className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            What you&apos;ll do
          </h2>

          <ol className="mt-7 space-y-5 border-l border-[#e3dfd7] pl-6">
            {tour.locations.map((location, index) => (
              <li key={`${location.day}-${index}`} className="relative">
                <span className="absolute -left-[30px] top-1.5 flex h-3 w-3 items-center justify-center rounded-full border-2 border-white bg-ink" />
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  {/^\d+$/.test(String(location.day)) ? `Day ${location.day}` : location.day}
                </p>
                <p className="mt-1.5 text-[0.9375rem] leading-7 text-ink-soft">
                  {location.description}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section
        id="guides"
        aria-labelledby="guides-heading"
        className="scroll-mt-36 border-t border-[#ebe8e1] pt-12"
      >
        <p className="eyebrow">Your guide</p>
        <h2 id="guides-heading" className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
          Who you&apos;ll travel with
        </h2>
        {tour.guides && tour.guides.length > 0 ? (
          <div className="mt-6 space-y-4">
            {tour.guides.map((guide) => (
              <TourGuidesInfo guide={guide} key={guide.id || guide.username} />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-ink-muted">
            Guide details will be confirmed with your operator.
          </p>
        )}
      </section>

      <section
        id="meeting"
        aria-labelledby="meeting-heading"
        className="scroll-mt-36 border-t border-[#ebe8e1] pt-12"
      >
        <p className="eyebrow">Logistics</p>
        <h2 id="meeting-heading" className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
          Where we&apos;ll meet
        </h2>
        <TourMapSection tour={tour} bounds={bounds} />
      </section>

      {mediaImages.length > 1 && (
        <section aria-labelledby="photos-heading" className="border-t border-[#ebe8e1] pt-12">
          <p className="eyebrow">Gallery</p>
          <h2 id="photos-heading" className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            More from this experience
          </h2>
          <PhotoGrid images={tour.images || []} title={tour.name || 'Tour'} />
        </section>
      )}
    </div>
  );
}
