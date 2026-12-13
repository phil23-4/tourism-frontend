export default function LoadingSpinner({ label = 'Loading…' }) {
  return (
    <div
      className="flex min-h-[70vh] flex-col items-center justify-center gap-4 pt-[72px]"
      role="status"
      aria-live="polite"
    >
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-black/15 border-t-ink" />
      <span className="text-sm text-ink-muted">{label}</span>
    </div>
  );
}
