import Image from 'next/image';
import Link from 'next/link';
import RatingDisplay from '../../common/RatingDisplay/RatingDisplay';
import { useRatingStars } from '../../../hooks/useRatingStars';

export default function Recommendations({ relatedAttractions = [] }) {
  if (!relatedAttractions || relatedAttractions.length === 0) {
    return (
      <div className="text-center py-12 bg-gray-800/50 rounded-lg">
        <p className="text-gray-200">No related attractions found.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-y-4 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4 lg:gap-x-8">
      {relatedAttractions.map((relatedAttraction) => {
        // Calculate rating stars directly instead of using hook
        const rating = relatedAttraction.ratingsAverage || 0;
        const fullStars = Math.floor(rating);
        const halfStars = rating % 1 >= 0.5 ? 1 : 0;
        const emptyStars = 5 - fullStars - halfStars;

        return (
          <Link
            key={relatedAttraction.id}
            href={`/attractions/${relatedAttraction.slug}`}
            shallow={false}
            className="group"
          >
            <div className="relative bg-gray-900/80 rounded-lg group hover:cursor-pointer">
              <div className="aspect-h-3 aspect-w-4 overflow-hidden rounded-t-lg">
                <Image
                  src={
                    relatedAttraction.mainImage?.url || '/images/default.jpg'
                  }
                  alt={relatedAttraction.attractionName || 'Attraction'}
                  fill
                  style={{ objectFit: "cover" }}
                  className="image-hover"
                />
              </div>
              <div className="space-y-2 p-4">
                <div className="lg:col-span-2">
                  <h1 className="text-sm font-semibold tracking-tight text-gray-200">
                    {relatedAttraction.attractionName}
                  </h1>
                  <div className="flex items-center mt-4">
                    <span className="mr-3 text-xs font-medium text-gray-400 hover:text-yellow-200 border-r border-gray-200 pr-3">
                      {relatedAttraction.category}
                    </span>
                    <RatingDisplay
                      fullStars={fullStars}
                      halfStars={halfStars}
                      emptyStars={emptyStars}
                      rating={rating}
                      reviews={relatedAttraction.ratingsQuantity || 0}
                      size="small"
                      font="xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
