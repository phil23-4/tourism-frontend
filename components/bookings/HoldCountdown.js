import { useEffect, useState } from 'react';
import {
  formatHoldCountdown,
  getHoldRemainingMs,
  isHoldExpired,
} from '../../lib/bookings';

export default function HoldCountdown({ booking, className = '' }) {
  const [now, setNow] = useState(() => Date.now());
  const active =
    booking?.status === 'pending' && Boolean(booking?.holdExpiresAt);
  const expired = active && isHoldExpired(booking, now);

  useEffect(() => {
    if (!active || expired) return undefined;

    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active, expired, booking?.holdExpiresAt]);

  if (!active) return null;

  const remaining = getHoldRemainingMs(booking, now);

  return (
    <p
      className={`text-xs font-medium ${
        expired ? 'text-[#8f2d1e]' : 'text-[#8a4b12]'
      } ${className}`}
    >
      {expired
        ? 'Hold expired — these places are no longer reserved.'
        : `Places held for ${formatHoldCountdown(remaining)} while we confirm.`}
    </p>
  );
}
