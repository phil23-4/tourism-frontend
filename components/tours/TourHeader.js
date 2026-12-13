import { MapPinIcon } from '@heroicons/react/24/outline';
import RatingStars from '../common/RatingStars';

export default function TourHeader({ tour }) {
  return (
    <div className="mx-auto mt-16 max-w-2xl sm:px-6  lg:max-w-7xl  lg:px-8">
      <h1 className="text-2xl font-extrabold tracking-wider text-gray-200 lg:text-6xl">
        {tour.name}
      </h1>

      <div className="flex items-center mt-4">
        <MapPinIcon className="h-6 w-6 text-gray-300" />
        <span className="ml-2 text-sm lg:text-xl font-medium text-gray-300  pr-3">
          {tour.location?.description || tour.location?.address || ''}
        </span>
        <div className="h-6 w-6 text-gray-300 ml-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="size-6"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5m-9-6h.008v.008H12v-.008ZM12 15h.008v.008H12V15Zm0 2.25h.008v.008H12v-.008ZM9.75 15h.008v.008H9.75V15Zm0 2.25h.008v.008H9.75v-.008ZM7.5 15h.008v.008H7.5V15Zm0 2.25h.008v.008H7.5v-.008Zm6.75-4.5h.008v.008h-.008v-.008Zm0 2.25h.008v.008h-.008V15Zm0 2.25h.008v.008h-.008v-.008Zm2.25-4.5h.008v.008H16.5v-.008Zm0 2.25h.008v.008H16.5V15Z"
            />
          </svg>
        </div>
        <span className="ml-2 text-sm lg:text-xl font-medium text-gray-300  pr-3">
          {tour.duration} {Number(tour.duration) === 1 ? 'day' : 'days'}
        </span>
        <div className="hidden lg:block pl-3 border-l border-gray-200  items-center">
          <RatingStars
            rating={tour.ratingsAverage}
            reviews={tour.reviews?.length || 0}
            size="large"
            font="large"
          />
        </div>
      </div>
    </div>
  );
}
