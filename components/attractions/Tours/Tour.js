import Image from 'next/image';
import Link from 'next/link';
import { StarIcon as SolidStarIcon } from '@heroicons/react/solid';
import { useRatingStars } from '../../../hooks/useRatingStars';
import RatingDisplay from '../../common/RatingDisplay/RatingDisplay';

export default function Tours({ tours = [], attraction }) {
  const { fullStars, halfStars, emptyStars } = useRatingStars(
    attraction.ratingsAverage
  );
  return (
    <div className="mt-6 space-y-4">
      {attraction.tours && attraction.tours.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {tours.map((tour, index) => (
            <div key={index} className="bg-gray-800/50 p-6 rounded-lg">
              <div className="aspect-w-3 aspect-h-2 mb-4">
                <Image
                  src={tour.mainImage.url}
                  alt={tour.name}
                  layout="fill"
                  objectFit="cover"
                  className="rounded-lg"
                />
              </div>
              <h3 className="text-lg font-medium text-gray-200 mb-2">
                {tour.name}
              </h3>
              <p className="text-sm text-gray-400 mb-4">{tour.summary}</p>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-xs text-gray-400">Duration</p>
                  <p className="text-sm text-gray-200">{tour.duration} days</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Group Size</p>
                  <p className="text-sm text-gray-200">
                    Max {tour.maxGroupSize} people
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Difficulty</p>
                  <p className="text-sm text-gray-200 capitalize">
                    {tour.difficulty}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Rating</p>
                  <div className="flex items-center">
                    <SolidStarIcon className="h-4 w-4 text-yellow-600" />
                    <span className="text-sm text-gray-200 ml-1">
                      {tour.ratingsAverage} ({tour.ratingsQuantity})
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400">From</p>
                  <p className="text-lg font-bold text-gray-200">
                    ${tour.price}
                    {tour.priceDiscount && (
                      <span className="text-sm text-gray-400 line-through ml-2">
                        ${tour.price + tour.priceDiscount}
                      </span>
                    )}
                  </p>
                </div>
                <Link href={`/tours/${tour.slug}`}>
                  <a className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-black bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500">
                    View Details
                  </a>
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-800/50 rounded-lg">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-200">
            No tours available
          </h3>
          <p className="mt-1 text-sm text-gray-400">
            There are currently no tours available for this attraction.
          </p>
        </div>
      )}
    </div>
  );
}
