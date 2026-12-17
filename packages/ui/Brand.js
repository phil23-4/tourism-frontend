export default function Brand({ light = false, compact = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-full ${
          light ? 'bg-white text-ink' : 'bg-ink text-white'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-[19px] w-[19px]">
          <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M3.9 9.4h16.2M3.9 14.6h16.2M12 3.75c2.2 2.4 3.3 5.15 3.3 8.25S14.2 17.85 12 20.25c-2.2-2.4-3.3-5.15-3.3-8.25S9.8 6.15 12 3.75Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!compact && (
        <span
          className={`text-[1.125rem] font-semibold tracking-[-0.045em] sm:text-[1.2rem] ${
            light ? 'text-white' : 'text-ink'
          }`}
        >
          Visit Zimbabwe
        </span>
      )}
    </span>
  );
}
