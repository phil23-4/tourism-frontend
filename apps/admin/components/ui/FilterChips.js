export default function FilterChips({
  label,
  options = [],
  value,
  onChange,
  className = '',
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex flex-wrap gap-2 ${className}`}
    >
      {options.map((option, index) => {
        const active = option.value === value;

        return (
          <button
            key={`${option.value}-${index}`}
            type="button"
            aria-pressed={active}
            onClick={() => onChange?.(option.value)}
            className={`relative inline-flex h-9 items-center rounded-full border px-3.5 text-[13px] font-medium transition-colors after:absolute after:-inset-1 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20 ${
              active
                ? 'border-ink bg-ink text-white'
                : 'border-line-control bg-paper text-ink-soft hover:border-ink hover:text-ink'
            }`}
          >
            <span>{option.label}</span>
            {typeof option.count === 'number' ? (
              <span
                className={`ml-1.5 tabular-nums ${
                  active ? 'text-white/70' : 'text-ink-muted'
                }`}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
