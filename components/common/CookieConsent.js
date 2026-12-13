import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getConsent, setConsent } from '../../lib/consent';

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(!getConsent());
  }, []);

  const choose = (value) => {
    setConsent(value);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className="fixed inset-x-4 bottom-4 z-[150] mx-auto max-w-3xl rounded-2xl border border-neutral-700 bg-neutral-900/95 p-4 shadow-2xl backdrop-blur sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-300">
          We use essential cookies to keep you signed in and optional analytics to
          improve the site. Read our{' '}
          <Link href="/cookies" className="font-medium text-yellow-400 hover:underline">
            cookie policy
          </Link>
          .
        </p>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => choose('essential')}
            className="rounded-lg border border-neutral-600 px-4 py-2 text-sm font-medium text-gray-100 hover:border-neutral-400"
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={() => choose('all')}
            className="rounded-lg bg-yellow-400 px-4 py-2 text-sm font-semibold text-black hover:bg-yellow-300"
          >
            Accept all
          </button>
        </div>
      </div>
    </div>
  );
}
