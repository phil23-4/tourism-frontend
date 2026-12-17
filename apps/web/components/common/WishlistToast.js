import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  HeartIcon as HeartOutline,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid } from '@heroicons/react/24/solid';
import { WISHLIST_NOTICE_EVENT } from '../../lib/saved';

/**
 * Global confirmation for wishlist toggles. Every SaveButton and card heart
 * dispatches the same notice event, so the feedback is identical everywhere.
 */
export default function WishlistToast() {
  const [notice, setNotice] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    const onNotice = (event) => {
      const action = event?.detail?.action;
      const item = event?.detail?.item;

      if (!action || !item) return;

      setNotice({ action, item, id: Date.now() });

      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setNotice(null), 6000);
    };

    window.addEventListener(WISHLIST_NOTICE_EVENT, onNotice);

    return () => {
      window.removeEventListener(WISHLIST_NOTICE_EVENT, onNotice);
      window.clearTimeout(timer.current);
    };
  }, []);

  const added = notice?.action === 'added';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-[200] flex justify-center px-4 sm:bottom-8"
    >
      {notice ? (
        <div
          key={notice.id}
          className="animate-rise pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl bg-ink p-4 pr-3 text-white shadow-float"
        >
          <span
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              added ? 'bg-accent text-white' : 'bg-white/15 text-white'
            }`}
          >
            {added ? (
              <HeartSolid className="h-4 w-4" aria-hidden="true" />
            ) : (
              <HeartOutline className="h-4 w-4" aria-hidden="true" />
            )}
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">
              {added ? 'Added to your wishlist' : 'Removed from your wishlist'}
            </p>
            <p className="mt-0.5 truncate text-xs text-white/65" title={notice.item.title}>
              {notice.item.title}
            </p>
          </div>

          {added ? (
            <Link
              href="/saved"
              aria-label="View your wishlist"
              className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-[#f4f2ed]"
            >
              View
            </Link>
          ) : null}

          <button
            type="button"
            onClick={() => {
              window.clearTimeout(timer.current);
              setNotice(null);
            }}
            aria-label="Dismiss notification"
            className="-my-1.5 -mr-1.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <XMarkIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
