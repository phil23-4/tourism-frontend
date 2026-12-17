import { MapPinIcon, StarIcon } from '@heroicons/react/24/outline';

export default function AttractionHeader({ attraction }) {
  const place =
    attraction.destination?.name ||
    attraction.location?.address ||
    'Zimbabwe';

  return (
    <div>
      <p className="text-sm text-ink-muted">
        {attraction.category} in {place}
      </p>
      <h1 className="display-sm mt-2 max-w-4xl">{attraction.attractionName}</h1>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-soft">
        {attraction.ratingsAverage ? (
          <span className="inline-flex items-center gap-1.5">
            <StarIcon className="h-4 w-4 text-ink" aria-hidden="true" />
            <span className="font-medium text-ink">
              {Number(attraction.ratingsAverage).toFixed(1)}
            </span>
            {attraction.ratingsQuantity ? (
              <span className="text-ink-muted">
                ({attraction.ratingsQuantity} reviews)
              </span>
            ) : null}
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5">
          <MapPinIcon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          {place}
        </span>
        <span>{attraction.category}</span>
      </div>
    </div>
  );
}
