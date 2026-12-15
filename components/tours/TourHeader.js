import { ClockIcon, MapPinIcon, StarIcon, UserGroupIcon } from '@heroicons/react/24/outline';

export default function TourHeader({ tour }) {
  const place =
    tour.location?.description || tour.location?.address || 'Zimbabwe';
  const duration = Number(tour.duration);
  const reviewCount = Number(tour.ratingsQuantity ?? tour.reviews?.length ?? 0);

  return (
    <div>
      <p className="text-sm text-ink-muted">{tour.category || 'Guided experience'} in {place}</p>
      <h1 className="display-sm mt-2 max-w-4xl">{tour.name}</h1>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-soft">
        {tour.ratingsAverage ? (
          <span className="inline-flex items-center gap-1.5">
            <StarIcon className="h-4 w-4 text-ink" aria-hidden="true" />
            <span className="font-medium text-ink">
              {Number(tour.ratingsAverage).toFixed(1)}
            </span>
            {reviewCount ? (
              <span className="text-ink-muted">
                ({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
              </span>
            ) : null}
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5">
          <ClockIcon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          {duration} {duration === 1 ? 'day' : 'days'}
        </span>
        {tour.maxGroupSize ? (
          <span className="inline-flex items-center gap-1.5">
            <UserGroupIcon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            Max {tour.maxGroupSize}
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5">
          <MapPinIcon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          {place}
        </span>
      </div>
    </div>
  );
}
