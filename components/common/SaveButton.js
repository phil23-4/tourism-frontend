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
      className={`inline-flex items-center gap-2 rounded-lg border border-neutral-700 bg-neutral-900/80 px-3 py-2 text-sm font-medium text-gray-100 hover:border-yellow-500 hover:text-yellow-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 ${className}`}
    >
      {saved ? (
        <BookmarkSolid className="h-5 w-5 text-yellow-400" aria-hidden="true" />
      ) : (
        <BookmarkOutline className="h-5 w-5" aria-hidden="true" />
      )}
      {saved ? 'Saved' : 'Save'}
    </button>
  );
}
