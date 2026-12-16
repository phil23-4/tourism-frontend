import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';

// Global feedback for client-side navigation (including ISR regeneration on
// the destination). Pages that render their own skeletons keep doing so; this
// guarantees every route change has a visible indicator.
export default function RouteProgress() {
  const router = useRouter();
  const { events, asPath } = router;
  const [loading, setLoading] = useState(false);
  const safetyTimer = useRef(null);

  useEffect(() => {
    const clearSafetyTimer = () => {
      window.clearTimeout(safetyTimer.current);
      safetyTimer.current = null;
    };

    const start = (url) => {
      // In-page hash links and the current URL do not load new data.
      if (typeof url === 'string') {
        if (url.startsWith('#')) return;
        if (url === asPath) return;
      }

      clearSafetyTimer();
      setLoading(true);
      safetyTimer.current = window.setTimeout(() => setLoading(false), 20000);
    };

    const stop = () => {
      clearSafetyTimer();
      setLoading(false);
    };

    events.on('routeChangeStart', start);
    events.on('routeChangeComplete', stop);
    events.on('routeChangeError', stop);

    return () => {
      clearSafetyTimer();
      events.off('routeChangeStart', start);
      events.off('routeChangeComplete', stop);
      events.off('routeChangeError', stop);
    };
  }, [events, asPath]);

  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 z-[300] h-0.5 overflow-hidden transition-opacity duration-150 ${
          loading ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {loading ? (
          <span className="route-progress-bar block h-full w-1/3 rounded-full bg-accent" />
        ) : null}
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {loading ? 'Loading page…' : ''}
      </span>
    </>
  );
}
