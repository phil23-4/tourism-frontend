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
      className="fixed inset-x-4 bottom-4 z-[150] mx-auto max-w-3xl rounded-2xl border border-[#e7e3db] bg-white/95 p-4 shadow-soft backdrop-blur sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-soft">
          We use essential cookies to keep you signed in and optional analytics to
          improve the site. Read our{' '}
          <Link href="/cookies" className="font-medium text-ink underline underline-offset-4">
            cookie policy
          </Link>
          .
        </p>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => choose('essential')}
            className="btn-outline btn-sm"
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={() => choose('all')}
            className="btn-dark btn-sm"
          >
            Accept all
          </button>
        </div>
      </div>
    </div>
  );
}
