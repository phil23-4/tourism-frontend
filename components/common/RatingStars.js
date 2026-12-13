import { useState, useEffect, useMemo, useCallback } from 'react';
import { StarIcon as SolidStarIcon } from '@heroicons/react/24/solid';
import { StarIcon as OutlineStarIcon } from '@heroicons/react/24/outline';

export default function RatingStars({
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
    large: 'text-lg font-semibold',
  };

  // Memoized values
  const fullStars = useMemo(() => Math.floor(rating), [rating]);
  const halfStars = useMemo(() => (rating % 1 >= 0.5 ? 1 : 0), [rating]);
  const emptyStars = useMemo(
    () => 5 - fullStars - halfStars,
    [fullStars, halfStars]
  );

  return (
    <div className="flex items-center">
      <div className="flex items-center">
        {/* Full stars */}
        {[...Array(fullStars)].map((_, index) => (
          <SolidStarIcon
            key={`full-${index}`}
            className={`${starSizes[size]} flex-shrink-0 text-yellow-500`}
            aria-hidden="true"
          />
        ))}

        {/* Half star */}
        {halfStars === 1 && (
          <OutlineStarIcon
            key="half"
            className={`${starSizes[size]} flex-shrink-0 text-yellow-500`}
            aria-hidden="true"
          />
        )}

        {/* Empty stars */}
        {[...Array(emptyStars)].map((_, index) => (
          <OutlineStarIcon
            key={`empty-${index}`}
            className={`${starSizes[size]} flex-shrink-0 text-gray-500`}
            aria-hidden="true"
          />
        ))}
      </div>
      <p className="sr-only">{rating} out of 5 stars</p>
      <span className={`ml-2  ${fontOptions[font]} text-gray-400`}>
        {reviews} review{reviews !== 1 ? 's' : ''}
      </span>
    </div>
  );
}
