import { formatMajorAmount, formatMinorAmount } from '@visit-zimbabwe/shared/money';

export default function Money({
  amount,
  currency = 'USD',
  minor = false,
  className = '',
}) {
  const formatted = minor
    ? formatMinorAmount(amount, currency)
    : formatMajorAmount(amount, currency);

  return (
    <span className={`tabular-nums ${className}`}>{formatted || '—'}</span>
  );
}
