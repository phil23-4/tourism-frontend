import { roleLabel } from '../../lib/users';
import { InlineMessage, Spinner } from '../ui';

export default function GuidePicker({
  id,
  label = 'Guides',
  hint,
  error,
  options = [],
  value = [],
  onChange,
  loading = false,
  loadError = '',
}) {
  const describedBy = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const groupDescribedBy =
    [describedBy, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <fieldset aria-describedby={groupDescribedBy}>
      <legend className="admin-label">{label}</legend>
      {hint ? (
        <p id={describedBy} className="mt-2 text-[13px] leading-[18px] text-ink-muted">
          {hint}
        </p>
      ) : null}

      {loadError ? (
        <InlineMessage tone="error" className="mt-3">
          {loadError}
        </InlineMessage>
      ) : null}

      {loading ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-3 flex items-center gap-2 text-[13px] text-ink-muted"
        >
          <Spinner />
          Loading guides…
        </p>
      ) : options.length === 0 && loadError ? null : options.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">
          No guides or lead guides are available yet.
        </p>
      ) : (
        <div
          id={id}
          className="mt-3 grid max-h-[320px] gap-2 overflow-y-auto rounded-2xl border border-line-soft bg-paper p-3 sm:grid-cols-2"
        >
          {options.map((option) => {
            const checked = value.includes(option.id);

            return (
              <label
                key={option.id}
                className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-line-soft bg-surface-raised px-3 py-2 text-sm text-ink-soft transition-colors hover:border-line-strong"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => {
                    if (event.target.checked) {
                      onChange?.([...value, option.id]);
                    } else {
                      onChange?.(value.filter((entry) => entry !== option.id));
                    }
                  }}
                  className="h-5 w-5 rounded border-field text-accent focus:ring-accent"
                />
                <span className="min-w-0">
                  <span className="block truncate text-ink">
                    {option.name || option.username || option.id}
                  </span>
                  <span className="block truncate text-[13px] leading-[18px] text-ink-muted">
                    {roleLabel(option.role)}
                    {option.username ? ` · @${option.username}` : ''}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      )}

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-2 text-[13px] leading-[18px] text-danger"
        >
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
