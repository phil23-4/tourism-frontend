import { StarIcon as SolidStarIcon } from '@heroicons/react/24/solid';
import { StarIcon as OutlineStarIcon } from '@heroicons/react/24/outline';

export default function RatingDisplay({
  fullStars,
  halfStars,
  emptyStars,
  rating,
  reviews,
  size = 'small',
  font = 'small',
}) {
  const starSizes = {
    small: 'h-4 w-4',
    medium: 'h-5 w-5',
    large: 'h-6 w-6',
  };
  const fontOptions = {
    xs: 'text-xs',
    small: 'text-sm font-medium',
  };
  return (
    <div className="flex items-center">
      <div className="flex items-center">
        {[...Array(fullStars)].map((_, index) => (
          <SolidStarIcon
            key={`full-${index}`}
            className={`${starSizes[size]} flex-shrink-0 text-yellow-500`}
            aria-hidden="true"
          />
        ))}
        {halfStars === 1 && (
          <OutlineStarIcon
            key="half"
            className={`${starSizes[size]} flex-shrink-0 text-yellow-500`}
            aria-hidden="true"
          />
        )}
        {[...Array(emptyStars)].map((_, index) => (
          <OutlineStarIcon
            key={`empty-${index}`}
            className={`${starSizes[size]} flex-shrink-0 text-gray-500`}
            aria-hidden="true"
          />
        ))}
      </div>
      <p className="sr-only">{rating} out of 5 stars</p>
      <span
        className={`${fontOptions[font]} ml-3  text-gray-200 hover:text-yellow-200`}
      >
        {reviews.length} {reviews.length > 1 ? 'reviews' : 'review'}
      </span>
    </div>
  );
}
