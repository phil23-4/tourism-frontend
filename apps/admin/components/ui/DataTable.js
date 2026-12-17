import {
  ChevronDownIcon,
  ChevronUpDownIcon,
  ChevronUpIcon,
} from '@heroicons/react/24/outline';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';
import Skeleton from './Skeleton';

const ALIGN_CLASSES = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

const HEADER_BASE =
  'border-b border-line-soft px-4 py-3 text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted';

export default function DataTable({
  columns = [],
  rows = [],
  rowKey = 'id',
  loading = false,
  loadingLabel = 'Loading…',
  loadingRows = 6,
  empty,
  error = '',
  errorTitle = 'We could not load this list.',
  onRetry,
  caption,
  sortField,
  sortDirection = 'asc',
  onSortChange,
  minWidthClass = 'min-w-[720px]',
  className = '',
}) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const columnCount = Math.max(1, columns.length);
  const safeLoadingRows = Math.min(
    Math.max(1, Number(loadingRows) || 6),
    8
  );
  const emptyState = empty ?? (
    <EmptyState
      variant="inline"
      title="No results yet"
      description="Nothing matches the current view."
    />
  );

  const keyFor = (row, index) => {
    if (typeof rowKey === 'function') return rowKey(row, index);
    return row?.[rowKey] ?? index;
  };

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-line-soft bg-paper ${className}`}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <p role="status" aria-live="polite" className="sr-only">
          {loadingLabel}
        </p>
      ) : null}

      <div className="overflow-x-auto">
        <table className={`w-full border-collapse ${minWidthClass}`}>
          {caption ? <caption className="sr-only">{caption}</caption> : null}

          <thead className="bg-paper-warm">
            <tr>
              {columns.map((column, columnIndex) => {
                const key = column.key || column.header || columnIndex;
                const align =
                  ALIGN_CLASSES[column.align] || ALIGN_CLASSES.left;
                const field = column.sortField || column.key;
                const sortable = Boolean(
                  column.sortable && onSortChange && field
                );
                const active = sortable && sortField === field;
                const ariaSort = active
                  ? sortDirection === 'desc'
                    ? 'descending'
                    : 'ascending'
                  : 'none';
                const SortIcon = active
                  ? sortDirection === 'desc'
                    ? ChevronDownIcon
                    : ChevronUpIcon
                  : ChevronUpDownIcon;

                return (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={sortable ? ariaSort : undefined}
                    className={`${HEADER_BASE} ${align} ${
                      column.headerClassName || ''
                    }`}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() =>
                          onSortChange(
                            field,
                            active && sortDirection === 'asc' ? 'desc' : 'asc'
                          )
                        }
                        className={`inline-flex min-h-6 items-center gap-1 rounded-full transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20 ${
                          align === 'text-right' ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>{column.header}</span>
                        <SortIcon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            active ? 'text-ink' : 'text-ink-muted'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {error ? (
              <tr>
                <td colSpan={columnCount} className="px-4 py-5">
                  <ErrorState
                    title={errorTitle}
                    description={error}
                    onRetry={onRetry}
                  />
                </td>
              </tr>
            ) : loading ? (
              Array.from({ length: safeLoadingRows }, (_, rowIndex) => {
                const isLast = rowIndex === safeLoadingRows - 1;

                return (
                  <tr key={`skeleton-${rowIndex}`} aria-hidden="true">
                    {columns.map((column, columnIndex) => (
                      <td
                        key={`skeleton-${rowIndex}-${
                          column.key || columnIndex
                        }`}
                        className={`px-4 py-4 ${
                          isLast ? '' : 'border-b border-line-soft'
                        }`}
                      >
                        <Skeleton
                          className={`h-3 ${
                            columnIndex === 0 ? 'w-3/5' : 'w-4/5'
                          }`}
                        />
                      </td>
                    ))}
                  </tr>
                );
              })
            ) : safeRows.length === 0 ? (
              <tr>
                <td colSpan={columnCount} className="px-4 py-5">
                  {emptyState}
                </td>
              </tr>
            ) : (
              safeRows.map((row, rowIndex) => {
                const isLast = rowIndex === safeRows.length - 1;

                return (
                  <tr
                    key={keyFor(row, rowIndex)}
                    className="hover:bg-surface-raised"
                  >
                    {columns.map((column, columnIndex) => {
                      const align =
                        ALIGN_CLASSES[column.align] || ALIGN_CLASSES.left;
                      const value = column.render
                        ? column.render(row, rowIndex)
                        : row?.[column.key];
                      const content =
                        value === null || value === undefined || value === ''
                          ? '—'
                          : value;

                      return (
                        <td
                          key={`${keyFor(row, rowIndex)}-${
                            column.key || columnIndex
                          }`}
                          className={`px-4 py-3.5 text-sm leading-[22px] text-ink-soft ${align} ${
                            isLast ? '' : 'border-b border-line-soft'
                          } ${column.cellClassName || ''}`}
                        >
                          {content}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
