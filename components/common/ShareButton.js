import { useEffect, useRef, useState } from 'react';
import { CheckIcon, ShareIcon } from '@heroicons/react/24/outline';

export default function ShareButton({ title, className = '' }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const statusTimer = useRef(null);

  useEffect(
    () => () => {
      window.clearTimeout(statusTimer.current);
    },
    []
  );

  const showStatus = (message) => {
    setStatus(message);
    window.clearTimeout(statusTimer.current);
    statusTimer.current = window.setTimeout(() => setStatus(''), 2500);
  };

  const share = async () => {
    if (busy) return;

    setBusy(true);
    const url = window.location.href;

    try {
      if (navigator.share) {
        try {
          await navigator.share({ title, url });
          showStatus('Shared');
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }

      try {
        await navigator.clipboard.writeText(url);
        showStatus('Link copied');
      } catch {
        showStatus('Could not copy link');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={share}
        disabled={busy}
        aria-busy={busy}
        className={`inline-flex items-center gap-2 rounded-full border border-[#e3dfd7] bg-white px-4 py-2.5 text-[0.8125rem] font-medium text-ink transition hover:border-ink ${className}`}
      >
        {status ? (
          <CheckIcon className="h-4 w-4 text-accent" aria-hidden="true" />
        ) : (
          <ShareIcon className="h-4 w-4" aria-hidden="true" />
        )}
        {busy ? 'Sharing…' : 'Share'}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {status}
      </span>
    </>
  );
}
