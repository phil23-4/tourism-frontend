import { StarIcon as SolidStarIcon } from '@heroicons/react/solid';
import { StarIcon as OutlineStarIcon } from '@heroicons/react/outline';

export default function RatingDisplay({
  fullStars,
  halfStars,
  emptyStars,
  rating,
  reviews,
}) {
  return (
    <div className="flex items-center mt-4">
      <div className="flex items-center">
        <span className="mr-3 text-sm font-medium text-gray-200 hover:text-yellow-200 border-r border-gray-200 pr-3">
          {reviews.category}{' '}
        </span>
        {[...Array(fullStars)].map((_, index) => (
          <SolidStarIcon
            key={`full-${index}`}
            className="text-yellow-600 h-5 w-5 flex-shrink-0"
            aria-hidden="true"
          />
        ))}
        {halfStars === 1 && (
          <OutlineStarIcon
            key="half"
            className="text-yellow-600 h-5 w-5 flex-shrink-0"
            aria-hidden="true"
          />
        )}
        {[...Array(emptyStars)].map((_, index) => (
          <OutlineStarIcon
            key={`empty-${index}`}
            className="text-yellow-50 h-5 w-5 flex-shrink-0"
            aria-hidden="true"
          />
        ))}
      </div>
      <p className="sr-only">{rating} out of 5 stars</p>
      <span className="ml-3 text-sm font-medium text-gray-200 hover:text-yellow-200">
        {reviews.length} {reviews.length > 1 ? 'reviews' : 'review'}
      </span>
    </div>
  );
}
