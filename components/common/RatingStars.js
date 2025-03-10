import { StarIcon } from '@heroicons/react/solid';

export default function RatingStars({ rating, size = 'small' }) {
  const starSizes = {
    small: 'h-4 w-4',
    medium: 'h-5 w-5',
    large: 'h-6 w-6',
  };

  return (
    <div className="flex items-center">
      <div className="flex items-center">
        {[0, 1, 2, 3, 4].map((index) => (
          <StarIcon
            key={index}
            className={`${starSizes[size]} flex-shrink-0 ${
              Math.round(rating) > index ? 'text-yellow-300' : 'text-gray-500'
            }`}
            aria-hidden="true"
          />
        ))}
      </div>
      <span className="ml-2 text-xs text-gray-400">({rating.toFixed(1)})</span>
    </div>
  );
}
