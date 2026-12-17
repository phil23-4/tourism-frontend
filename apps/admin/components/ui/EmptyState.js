import { InboxIcon } from '@heroicons/react/24/outline';

export default function EmptyState({
  icon: Icon = InboxIcon,
  title,
  description,
  action,
  variant = 'page',
  className = '',
}) {
  const inline = variant === 'inline';

  if (inline) {
    return (
      <div
        className={`rounded-2xl border border-dashed border-line-strong bg-surface-raised px-5 py-12 text-center ${className}`}
      >
        {title ? (
          <p className="text-sm font-medium text-ink">{title}</p>
        ) : null}
        {description ? (
          <p className="mx-auto mt-1 max-w-[480px] text-sm leading-[22px] text-ink-muted">
            {description}
          </p>
        ) : null}
        {action ? (
          <div className="mt-4 flex justify-center">{action}</div>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 rounded-3xl bg-paper px-6 py-16 text-center ${className}`}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-paper shadow-sm ring-1 ring-line-soft">
        <Icon className="h-6 w-6 text-ink-muted" aria-hidden="true" />
      </span>
      {title ? <h2 className="text-xl sm:text-2xl">{title}</h2> : null}
      {description ? (
        <p className="max-w-[480px] text-sm leading-[22px] text-ink-muted">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
