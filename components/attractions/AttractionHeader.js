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
      <RatingDisplay
        fullStars={fullStars}
        halfStars={halfStars}
        emptyStars={emptyStars}
        rating={attraction.ratingsAverage}
        reviews={attraction.reviews}
      />
    </div>
  );
}
