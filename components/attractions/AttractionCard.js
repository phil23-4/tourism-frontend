import Image from 'next/image';
import Link from 'next/link';
import RatingStars from '../common/RatingStars';
import DistanceDisplay from '../DistanceDisplay';

function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

export default function AttractionCard({
  attraction,
  userLocation,
  viewType = 'grid',
  className,
}) {
  return (
    <Link
      key={attraction.id}
      href={`/attractions/${attraction.slug}`}
      className="group block transition-transform hover:-translate-y-1"
    >
      <div
        className={classNames(
          'group relative cursor-pointer  bg-gray-900/80 rounded-lg ',
          viewType === 'list' ? 'h-full' : 'h-auto',
          className
        )}
      >
        {' '}
        <div
          className={classNames(
            'relative aspect-w-4 overflow-hidden',
            viewType === 'list' ? 'md:w-72 h-full' : 'h-48 rounded-t-xl'
          )}
        >
          <Image
            src={attraction.mainImage?.url || '/images/hero.svg'}
            alt={attraction.attractionName}
            width={300}
            height={200}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover h-full w-full image-hover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        </div>
        {/* Content Container */}
        <div
          className={classNames(
            'relative flex flex-col',
            viewType === 'list'
              ? 'md:flex-1 p-4 md:p-6'
              : 'h-[calc(100%-12rem)] p-4'
          )}
        >
          <div
            className={classNames(
              'space-y-2',
              viewType === 'list' ? 'flex-1' : 'h-full flex flex-col'
            )}
          >
            <h2 className="text-sm font-semibold tracking-tight text-gray-200 line-clamp-2">
              {attraction.attractionName}
            </h2>

            <div className="flex flex-col space-y-2 py-2">
              <div className="flex items-center">
                <span className="mr-3 text-xs font-medium text-gray-400 border-r border-gray-200 pr-3">
                  {attraction.category}{' '}
                </span>
                <RatingStars
                  rating={attraction.ratingsAverage}
                  reviews={attraction.ratingsQuantity}
                />
              </div>
            </div>
            {userLocation && attraction.location && (
              <DistanceDisplay
                attraction={attraction}
                userLocation={userLocation}
              />
            )}
            {/* Description - Only show in list view */}
            {viewType === 'list' && (
              <p className="text-sm  text-gray-400 line-clamp-3">
                {attraction.summary}
              </p>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
