import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { StarIcon as SolidStarIcon } from '@heroicons/react/24/solid';
import { StarIcon as OutlineStarIcon } from '@heroicons/react/24/outline';
import { formatDate } from '../../../utils/formatDate';
import { REVIEW_TARGET_LABELS } from '../../../lib/reviews';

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

function reviewAuthorName(review) {
  return (
    [
      review.user?.profile?.personal_info?.firstName,
      review.user?.profile?.personal_info?.lastName,
    ]
      .filter(Boolean)
      .join(' ') ||
    review.authorDisplay ||
    review.user?.username ||
    'Traveller'
  );
}

export default function ReviewCard({
  review,
  target = null,
  isOwn = false,
  canEdit = false,
  canDelete = false,
  onEdit,
  onDelete,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const name = reviewAuthorName(review);
  const rating = Math.round(Number(review?.rating) || 0);

  const handleDelete = async () => {
    if (deleting) return;

    setDeleting(true);
    setDeleteError('');

    try {
      await onDelete?.(review);
    } catch (error) {
      setDeleteError(error.message || 'We could not delete this review.');
      setDeleting(false);
    }
  };

  return (
    <article className="flex flex-col rounded-2xl border border-[#ebe8e1] bg-white p-6">
      {target ? (
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
          {REVIEW_TARGET_LABELS[target.type] || 'Review'}
          {target.href ? (
            <>
              {' · '}
              <Link
                href={target.href}
                className="normal-case tracking-normal text-ink underline-offset-4 hover:underline"
              >
                {target.name}
              </Link>
            </>
          ) : (
            <span className="normal-case tracking-normal text-ink">{target.name}</span>
          )}
        </p>
      ) : null}

      <div className="flex items-center gap-1" aria-hidden="true">
        {[...Array(rating)].map((_, starIndex) => (
          <SolidStarIcon key={`full-${starIndex}`} className="h-3.5 w-3.5 text-ink" />
        ))}
        {[...Array(Math.max(0, 5 - rating))].map((_, starIndex) => (
          <OutlineStarIcon
            key={`empty-${starIndex}`}
            className="h-3.5 w-3.5 text-black/15"
          />
        ))}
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
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
            {name}
            {isOwn ? (
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.08em] text-accent-dark">
                Your review
              </span>
            ) : null}
          </p>
          <p className="text-xs text-ink-muted">
            {review.createdAt ? formatDate(review.createdAt) : 'Traveller'}
          </p>
        </div>
      </footer>

      {(canEdit || canDelete) && (
        <div className="mt-5 border-t border-[#f0ede7] pt-4">
          {confirmingDelete ? (
            <div className="rounded-xl bg-[#fdf6f4] p-3">
              <p className="text-sm text-ink-soft">
                Delete this review? This cannot be undone from your account.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleDelete}
                  className="text-sm font-semibold text-[#8f2d1e] underline-offset-4 hover:underline disabled:opacity-60"
                  disabled={deleting}
                  aria-busy={deleting}
                >
                  {deleting ? 'Deleting…' : 'Yes, delete review'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingDelete(false);
                    setDeleteError('');
                  }}
                  className="text-sm font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
                  disabled={deleting}
                >
                  Keep review
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              {canEdit ? (
                <button
                  type="button"
                  onClick={() => onEdit?.(review)}
                  className="text-sm font-medium text-ink underline-offset-4 hover:underline"
                >
                  Edit review
                </button>
              ) : null}
              {canDelete ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingDelete(true);
                    setDeleteError('');
                  }}
                  className="text-sm font-medium text-[#8f2d1e] underline-offset-4 hover:underline"
                >
                  Delete review
                </button>
              ) : null}
            </div>
          )}

          {deleteError ? (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {deleteError}
            </p>
          ) : null}
        </div>
      )}
    </article>
  );
}
