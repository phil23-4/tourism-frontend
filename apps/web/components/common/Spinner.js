// Inline loading indicator for text-based status rows. Buttons get the same
// spinner automatically from `button[aria-busy="true"]::before` in global CSS.
export default function Spinner({ className = 'h-4 w-4' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  );
}
