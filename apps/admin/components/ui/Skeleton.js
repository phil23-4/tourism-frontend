export default function Skeleton({ className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded-full bg-surface-muted ${className}`}
    />
  );
}
