import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';
import PlaceCard from '../common/PlaceCard';
import RatingStars from '../common/RatingStars';
import SaveButton from '../common/SaveButton';

function metaFor(attraction) {
  const place = attraction.destination?.name || attraction.location?.address;
  return [place, attraction.category].filter(Boolean).join(' · ');
}

export default function AttractionCard({
  attraction,
  userLocation,
  viewType = 'grid',
  className = '',
}) {
  const href = `/attractions/${attraction.slug}`;
  const image = attraction.mainImage?.url || '/images/hero.svg';
  const description = attraction.summary || attraction.description || '';
  const wishlistItem = {
    type: 'attraction',
    id: attraction.id,
    title: attraction.attractionName,
    subtitle: attraction.category || '',
    url: href,
    image: attraction.mainImage?.url || null,
  };

  if (viewType === 'list') {
    return (
      <div className={`group relative ${className}`}>
        <Link
          href={href}
          className="flex flex-col gap-5 rounded-2xl border border-[#ebe8e1] bg-white p-4 transition hover:border-[#d8d3c9] sm:flex-row sm:items-center"
        >
          <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-[#efede6] sm:aspect-[4/3] sm:w-60">
            <Image
              src={image}
              alt={attraction.attractionName}
              fill
              sizes="(max-width: 640px) 100vw, 240px"
              className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
          </div>
          <div className="min-w-0 flex-1 sm:py-2">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              {attraction.category}
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink">
              {attraction.attractionName}
            </h2>
            <p className="mt-1 text-[0.8125rem] text-ink-muted">{metaFor(attraction)}</p>
            {description ? (
              <p className="mt-3 line-clamp-2 text-sm leading-6 text-ink-soft">
                {description}
              </p>
            ) : null}
            <div className="mt-3">
              <RatingStars
                rating={attraction.ratingsAverage || 0}
                reviews={attraction.ratingsQuantity || 0}
              />
            </div>
          </div>
          <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e3dfd7] text-ink transition group-hover:border-ink sm:inline-flex">
            <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
          </span>
        </Link>
        <SaveButton item={wishlistItem} variant="icon" />
      </div>
    );
  }

  return (
    <PlaceCard
      href={href}
      image={image}
      title={attraction.attractionName}
      badge={attraction.category}
      rating={attraction.ratingsAverage}
      reviews={attraction.ratingsQuantity}
      meta={metaFor(attraction)}
      aspect="aspect-[4/3]"
      className={className}
    />
  );
}
