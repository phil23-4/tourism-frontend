import Image from 'next/image';
import { StarIcon as SolidStarIcon } from '@heroicons/react/24/solid';
import { StarIcon as OutlineStarIcon } from '@heroicons/react/24/outline';
import RatingDisplay from '../../common/RatingDisplay/RatingDisplay';
import { formatDate } from '../../../utils/formatDate';

// `next/image` throws when a remote host is not allow-listed in next.config.js.
const OPTIMIZED_IMAGE_HOSTS = [
  'res.cloudinary.com',
  'images.unsplash.com',
  'ui-avatars.com',
];

function canOptimizeImage(url) {
  try {
    return OPTIMIZED_IMAGE_HOSTS.includes(new URL(url).hostname);
  } catch (error) {
    return false;
  }
}

export default function Reviews({ reviews = [] }) {
  if (!reviews || reviews.length === 0) {
    return (
      <div className="text-center py-12 bg-gray-800/50 rounded-lg">
        <p className="text-gray-200">No reviews yet for this attraction.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
      {reviews.map((review, index) => (
        <div
          key={review.id || index}
          className="group pt-8 flex flex-col bg-white border border-gray-200 shadow-2xs rounded-xl hover:shadow-md focus:outline-hidden focus:shadow-md transition dark:bg-neutral-900 dark:border-neutral-800"
        >
          {/* Review content */}
          <div className="sm:-ms-4 py-6 sm:px-4">
            <blockquote className="relative gap-x-5 px-4 ">
              <svg
                className="absolute top-0 start-0 transform -translate-x-4 -translate-y-2 size-12 text-gray-200 dark:text-neutral-400"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M7.39762 10.3C7.39762 11.0733 7.14888 11.7 6.6514 12.18C6.15392 12.6333 5.52552 12.86 4.76621 12.86C3.84979 12.86 3.09047 12.5533 2.48825 11.94C1.91222 11.3266 1.62421 10.4467 1.62421 9.29999C1.62421 8.07332 1.96459 6.87332 2.64535 5.69999C3.35231 4.49999 4.33418 3.55332 5.59098 2.85999L6.4943 4.25999C5.81354 4.73999 5.26369 5.27332 4.84476 5.85999C4.45201 6.44666 4.19017 7.12666 4.05926 7.89999C4.29491 7.79332 4.56983 7.73999 4.88403 7.73999C5.61716 7.73999 6.21938 7.97999 6.69067 8.45999C7.16197 8.93999 7.39762 9.55333 7.39762 10.3ZM14.6242 10.3C14.6242 11.0733 14.3755 11.7 13.878 12.18C13.3805 12.6333 12.7521 12.86 11.9928 12.86C11.0764 12.86 10.3171 12.5533 9.71484 11.94C9.13881 11.3266 8.85079 10.4467 8.85079 9.29999C8.85079 8.07332 9.19117 6.87332 9.87194 5.69999C10.5789 4.49999 11.5608 3.55332 12.8176 2.85999L13.7209 4.25999C13.0401 4.73999 12.4903 5.27332 12.0713 5.85999C11.6786 6.44666 11.4168 7.12666 11.2858 7.89999C11.5215 7.79332 11.7964 7.73999 12.1106 7.73999C12.8437 7.73999 13.446 7.97999 13.9173 8.45999C14.3886 8.93999 14.6242 9.55333 14.6242 10.3Z"
                  fill="currentColor"
                />
              </svg>
              <div className="relative z-10">
                <p className="text-sm italic text-gray-800 dark:text-gray-200">
                  {review.review || 'No review provided.'}
                </p>
              </div>
              <div className="mt-2 flex items-center">
                {[...Array(Math.round(review.rating || 0))].map((_, index) => (
                  <SolidStarIcon
                    key={`review-full-${index}`}
                    className="text-yellow-600 h-4 w-4 flex-shrink-0"
                    aria-hidden="true"
                  />
                ))}
                {[
                  ...Array(
                    Math.max(0, 5 - Math.round(review.rating || 0))
                  ),
                ].map((_, index) => (
                  <OutlineStarIcon
                    key={`review-empty-${index}`}
                    className="text-yellow-50 h-4 w-4 flex-shrink-0"
                    aria-hidden="true"
                  />
                ))}
                <span className="sr-only">{review.rating} out of 5 stars</span>
              </div>
            </blockquote>
            <footer className="mt-8">
              <div className="flex items-center gap-x-2">
                {review.user?.profile?.photo?.url &&
                canOptimizeImage(review.user.profile.photo.url) ? (
                  <Image
                    src={review.user.profile.photo.url}
                    alt={`${
                      review.user?.profile?.personal_info?.firstName || 'User'
                    }`}
                    width={40}
                    height={40}
                    loading="lazy"
                    className="rounded-2xl size-12  object-cover bg-gray-200 dark:bg-neutral-800"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center">
                    <span className="text-gray-200">
                      {review.user?.profile?.personal_info?.firstName?.[0] ||
                        '?'}
                    </span>
                  </div>
                )}
                <div className="grow">
                  <div className="text-sm font-semibold text-gray-800 dark:text-neutral-200">
                    {review.user?.profile?.personal_info?.firstName ||
                      review.authorDisplay ||
                      review.user?.username ||
                      'Deleted user'}{' '}
                    {review.user?.profile?.personal_info?.lastName || ''}
                  </div>
                  <div className="text-xs text-gray-500">
                    {review.createdAt ? formatDate(review.createdAt) : null}
                  </div>
                </div>
              </div>
            </footer>
          </div>
        </div>
      ))}
    </div>
  );
}
