import Image from 'next/image';
import Link from 'next/link';

import RatingStars from '../common/RatingStars';
import DistanceDisplay from '../DistanceDisplay';

export default function TourCard({ tour, userLocation }) {
  return (
    <Link
      href={`/tours/${tour.slug}`}
      className="group block transition-transform hover:-translate-y-1"
    >
      <div className="relative bg-gray-900/80 rounded-lg overflow-hidden">
        <div className="aspect-w-4 relative">
          <Image
            src={tour.mainImage?.url || '/images/hero.svg'}
            alt={tour.name}
            fill
            width={400}
            height={300}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>
        <div className="p-4 space-y-2">
          <h2 className="text-sm font-semibold tracking-tight text-gray-200 line-clamp-2">
            {tour.name}
          </h2>
          <div className="flex flex-col space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-medium text-gray-400">
                {tour.duration} Days
              </span>
              <span className="text-sm font-semibold text-yellow-500">
                ${(tour.priceDiscount ?? tour.price).toLocaleString()}
              </span>
            </div>
            <span className="text-xs font-medium text-gray-400">
              {tour.category}
            </span>
            <RatingStars rating={tour.ratingsAverage} />
          </div>
          {userLocation && tour.location && (
            <DistanceDisplay attraction={tour} userLocation={userLocation} />
          )}
        </div>
      </div>
    </Link>
  );
}
