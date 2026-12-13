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
      <div className="rounded-2xl border border-dashed border-[#dcd8d0] bg-[#fbfaf7] px-6 py-12 text-center">
        <p className="text-sm text-ink-muted">No reviews yet.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {reviews.map((review, index) => {
        const name =
          [
            review.user?.profile?.personal_info?.firstName,
            review.user?.profile?.personal_info?.lastName,
          ]
            .filter(Boolean)
            .join(' ') ||
          review.authorDisplay ||
          review.user?.username ||
          'Traveller';

        return (
          <article
            key={review.id || index}
            className="flex flex-col rounded-2xl border border-[#ebe8e1] bg-white p-6"
          >
            <div className="flex items-center gap-1" aria-hidden="true">
              {[...Array(Math.round(review.rating || 0))].map((_, starIndex) => (
                <SolidStarIcon
                  key={`full-${starIndex}`}
                  className="h-3.5 w-3.5 text-ink"
                />
              ))}
              {[...Array(Math.max(0, 5 - Math.round(review.rating || 0)))].map(
                (_, starIndex) => (
                  <OutlineStarIcon
                    key={`empty-${starIndex}`}
                    className="h-3.5 w-3.5 text-black/15"
                  />
                )
              )}
              <span className="sr-only">{review.rating} out of 5 stars</span>
            </div>

            <p className="mt-4 flex-1 text-[0.9375rem] leading-7 text-ink-soft">
              “{review.review || 'No review provided.'}”
            </p>

            <footer className="mt-6 flex items-center gap-3 border-t border-[#f0ede7] pt-5">
              {review.user?.profile?.photo?.url &&
              canOptimizeImage(review.user.profile.photo.url) ? (
                <Image
                  src={review.user.profile.photo.url}
                  alt={name}
                  width={36}
                  height={36}
                  loading="lazy"
                  className="h-9 w-9 rounded-full bg-[#efede6] object-cover"
                />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1efe9] text-xs font-semibold text-ink">
                  {name.charAt(0)}
                </span>
              )}
              <div>
                <p className="text-sm font-medium text-ink">{name}</p>
                <p className="text-xs text-ink-muted">
                  {review.createdAt ? formatDate(review.createdAt) : 'Traveller'}
                </p>
              </div>
            </footer>
          </article>
        );
      })}
    </div>
  );
}
