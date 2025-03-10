import Image from 'next/image';
import Link from 'next/link';
import RatingStars from '../common/RatingStars';
import DistanceDisplay from '../DistanceDisplay';

export default function AttractionCard({ attraction, userLocation }) {
  return (
    <Link
      key={attraction._id}
      href={`/attractions/${attraction.slug}`}
      className="group block transition-transform hover:-translate-y-1"
    >
      <div className=" relative bg-gray-900/80 rounded-lg overflow-hidden">
        <div className="aspect-w-4 relative">
          <Image
            src={attraction.mainImage.url}
            alt={attraction.attractionName}
            width={300}
            height={200}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover h-full w-full image-hover"
          />
        </div>
        <div className="p-4 space-y-2">
          <h2 className="text-sm font-semibold tracking-tight text-gray-200 line-clamp-2">
            {attraction.attractionName}
          </h2>
          <div className="flex flex-col space-y-2">
            <span className="text-xs font-medium text-gray-400">
              {attraction.category}
            </span>
            <RatingStars rating={attraction.ratingsAverage} />
          </div>
          {userLocation && attraction.location && (
            <DistanceDisplay
              attraction={attraction}
              userLocation={userLocation}
            />
          )}
        </div>
      </div>
    </Link>
  );
}
