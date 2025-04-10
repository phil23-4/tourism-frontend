import { useRatingStars } from '../../hooks/useRatingStars';
import RatingDisplay from '../common/RatingDisplay/RatingDisplay';

export default function AttractionHeader({ attraction }) {
  const { fullStars, halfStars, emptyStars } = useRatingStars(
    attraction.ratingsAverage
  );

  return (
    <div className="lg:col-span-2 lg:border-r lg:border-gray-200 lg:pr-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-gray-200 sm:text-3xl">
        {attraction.attractionName}
      </h1>

      <div className="flex items-center mt-4">
        <div className="flex items-center">
          <span className="mr-3 text-sm font-medium text-gray-200 hover:text-yellow-200 border-r border-gray-200 pr-3">
            {attraction.category}{' '}
          </span>
          <RatingDisplay
            fullStars={fullStars}
            halfStars={halfStars}
            emptyStars={emptyStars}
            rating={attraction.ratingsAverage}
            reviews={attraction.reviews}
            size="medium"
          />
        </div>
      </div>
    </div>
  );
}
