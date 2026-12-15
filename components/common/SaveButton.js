import { BookmarkIcon as BookmarkOutline } from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolid } from '@heroicons/react/24/solid';
import { HeartIcon as HeartOutline } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid } from '@heroicons/react/24/solid';
import { useSaved } from '../../hooks/useSaved';

export default function SaveButton({ item, className = '', variant = 'pill' }) {
  const { isSaved, toggle } = useSaved();
  const saved = isSaved(item);
  const title = item?.title || 'this item';
  const actionLabel = saved
    ? `Remove ${title} from wishlist`
    : `Add ${title} to wishlist`;

  const handleToggle = (event) => {
    // Card heart icons sit beside a stretched link; never let the tap navigate.
    event.preventDefault();
    event.stopPropagation();
    toggle(item);
  };

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={saved}
        aria-label={actionLabel}
        title={saved ? 'Remove from wishlist' : 'Add to wishlist'}
        className={`absolute right-3 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border text-white shadow-sm backdrop-blur-md transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
          saved
            ? 'border-white bg-white text-accent hover:bg-white'
            : 'border-white/30 bg-black/15 hover:bg-white hover:text-ink'
        } ${className}`}
      >
        {saved ? (
          <HeartSolid className="h-[18px] w-[18px] text-accent/95" aria-hidden="true" />
        ) : (
          <HeartOutline className="h-[18px] w-[18px]" aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={saved}
      className={`inline-flex items-center gap-2 rounded-full border border-[#e3dfd7] bg-white px-4 py-2.5 text-[0.8125rem] font-medium text-ink transition hover:border-ink ${className}`}
    >
      {saved ? (
        <BookmarkSolid className="h-4 w-4 text-accent" aria-hidden="true" />
      ) : (
        <BookmarkOutline className="h-4 w-4" aria-hidden="true" />
      )}
      {saved ? 'Saved' : 'Save'}
    </button>
  );
}
