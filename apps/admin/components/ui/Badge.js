const TONE_CLASSES = {
  positive: 'bg-accent-soft text-accent-dark',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-surface-muted text-ink',
};

export default function Badge({ tone = 'neutral', className = '', children }) {
  const toneClass = TONE_CLASSES[tone] || TONE_CLASSES.neutral;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase leading-none tracking-[0.08em] ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
}
