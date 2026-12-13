import { useState } from 'react';
import { CheckIcon, ShareIcon } from '@heroicons/react/24/outline';

export default function ShareButton({ title, className = '' }) {
  const [status, setStatus] = useState('');

  const share = async () => {
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setStatus('Link copied');
    } catch (error) {
      setStatus('Could not copy link');
    }

    window.setTimeout(() => setStatus(''), 2500);
  };

  return (
    <>
      <button
        type="button"
        onClick={share}
        className={`inline-flex items-center gap-2 rounded-lg border border-neutral-700 bg-neutral-900/80 px-3 py-2 text-sm font-medium text-gray-100 hover:border-yellow-500 hover:text-yellow-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 ${className}`}
      >
        {status ? (
          <CheckIcon className="h-5 w-5 text-green-400" aria-hidden="true" />
        ) : (
          <ShareIcon className="h-5 w-5" aria-hidden="true" />
        )}
        Share
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {status}
      </span>
    </>
  );
}
