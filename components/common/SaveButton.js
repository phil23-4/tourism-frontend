import { BookmarkIcon as BookmarkOutline } from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolid } from '@heroicons/react/24/solid';
import { useSaved } from '../../hooks/useSaved';

export default function SaveButton({ item, className = '' }) {
  const { isSaved, toggle } = useSaved();
  const saved = isSaved(item);

  return (
    <button
      type="button"
      onClick={() => toggle(item)}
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
