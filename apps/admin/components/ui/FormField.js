import { useId } from 'react';
import { ExclamationCircleIcon } from '@heroicons/react/24/outline';

export default function FormField({
  id,
  label,
  hint,
  error,
  optional = false,
  required = false,
  className = '',
  children,
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy =
    [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className}>
      <label htmlFor={fieldId} className="admin-label">
        {label}
        {optional ? (
          <span className="ml-1.5 font-normal text-ink-muted">Optional</span>
        ) : null}
      </label>

      <div className="mt-2">
        {typeof children === 'function'
          ? children({
              id: fieldId,
              describedBy,
              invalid: Boolean(error),
              required,
            })
          : children}
      </div>

      {hint ? (
        <p
          id={hintId}
          className="mt-2 text-[13px] leading-[18px] text-ink-muted"
        >
          {hint}
        </p>
      ) : null}

      {error ? (
        <p
          id={errorId}
          className="mt-2 flex items-start gap-1.5 text-[13px] leading-[18px] text-danger"
        >
          <ExclamationCircleIcon
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
