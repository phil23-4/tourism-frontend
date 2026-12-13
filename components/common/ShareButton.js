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
        className={`inline-flex items-center gap-2 rounded-full border border-[#e3dfd7] bg-white px-4 py-2.5 text-[0.8125rem] font-medium text-ink transition hover:border-ink ${className}`}
      >
        {status ? (
          <CheckIcon className="h-4 w-4 text-accent" aria-hidden="true" />
        ) : (
          <ShareIcon className="h-4 w-4" aria-hidden="true" />
        )}
        Share
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {status}
      </span>
    </>
  );
}
