import Image from 'next/image';
import Link from 'next/link';
import { StarIcon as SolidStarIcon } from '@heroicons/react/24/solid';
import RatingDisplay from '../../common/RatingDisplay/RatingDisplay';
import { useRatingStars } from '../../../hooks/useRatingStars';

export default function Tours({ tours = [], attraction }) {
  const { fullStars, halfStars, emptyStars } = useRatingStars(
    attraction.ratingsAverage
  );
  return (
    <div className="mt-6">
      {attraction.tours && attraction.tours.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tours.map((tour) => (
            <div
              key={tour.id}
              className="group relative bg-gray-800/50 rounded-xl overflow-hidden transition-transform hover:-translate-y-1 hover:shadow-xl"
            >
              {/* Image Container */}
              <div className="relative aspect-w-16 aspect-h-9">
                <Image
                  src={tour.mainImage?.url || '/images/hero.svg'}
                  alt={tour.name}
                  fill
                  style={{ objectFit: "cover" }}
                  className="transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                {tour.priceDiscount && (
                  <div className="absolute top-4 right-4 bg-yellow-500 text-black px-3 py-1 rounded-full text-sm font-semibold">
                    Save ${tour.price - tour.priceDiscount}
                  </div>
                )}
              </div>

              {/* Content Container */}
              <div className="p-6">
                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                  <h2 className="text-lg font-semibold text-gray-200 line-clamp-2">
                    {tour.name}
                  </h2>
                </div>

                {/* Summary */}
                <p className="text-sm text-gray-400 mb-6 line-clamp-2">
                  {tour.summary}
                </p>

                {/* Tour Details Grid */}
                <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
                  <div className="flex items-center space-x-2">
                    <svg
                      className="w-4 h-4 text-gray-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span className="text-gray-200">{tour.duration} days</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <svg
                      className="w-4 h-4 text-gray-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                      />
                    </svg>
                    <span className="text-gray-200">
                      Max {tour.maxGroupSize}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <svg
                      className="w-4 h-4 text-gray-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <span className="text-gray-200 capitalize">
                      {tour.difficulty}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RatingDisplay
                      fullStars={fullStars}
                      halfStars={halfStars}
                      emptyStars={emptyStars}
                      rating={tour.ratingsAverage}
                      reviews={tour.ratingsQuantity || 0}
                      size="small"
                    />
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-700">
                  <div>
                    <p className="text-xs text-gray-400">From</p>
                    <div className="flex items-baseline">
                      <span className="text-2xl font-bold text-yellow-500">
                        ${tour.priceDiscount ?? tour.price}
                      </span>
                      {tour.priceDiscount != null && (
                        <span className="ml-2 text-sm text-gray-400 line-through">
                          ${tour.price}
                        </span>
                      )}
                    </div>
                  </div>
                  <Link href={`/tours/${tour.slug}`}>
                    <a className="inline-flex items-center px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-black font-medium rounded-lg transition-colors">
                      Explore Now
                      <svg
                        className="w-4 h-4 ml-2"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </a>
                  </Link>
                </div>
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
