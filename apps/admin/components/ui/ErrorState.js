import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import Button from './Button';

export default function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
  retryLabel = 'Try again',
  className = '',
  children,
}) {
  return (
    <div
      role="alert"
      className={`rounded-2xl border border-danger-border bg-danger-panel p-5 ${className}`}
    >
      <div className="flex items-start gap-3">
        <ExclamationTriangleIcon
          className="mt-0.5 h-5 w-5 shrink-0 text-danger"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-medium text-ink">{title}</p>
          {description ? (
            <p className="mt-1 text-sm leading-[22px] text-ink-soft">
              {description}
            </p>
          ) : null}
          {children ? <div className="mt-3">{children}</div> : null}
          {onRetry ? (
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={onRetry}
            >
              {retryLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
