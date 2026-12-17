import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import Button from './Button';

export default function Pagination({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  disabled = false,
  className = '',
}) {
  const total = Math.max(1, Number(totalPages) || 1);
  const page = Math.min(Math.max(1, Number(currentPage) || 1), total);

  const change = (nextPage) => {
    if (disabled || nextPage < 1 || nextPage > total) return;
    onPageChange?.(nextPage);
  };

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-wrap items-center justify-between gap-3 ${className}`}
    >
      <p className="text-sm text-ink-muted">
        Page <span className="tabular-nums">{page}</span> of{' '}
        <span className="tabular-nums">{total}</span>
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => change(page - 1)}
          disabled={disabled || page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeftIcon className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Previous</span>
        </Button>

        <span
          aria-current="page"
          className="flex h-9 min-w-9 items-center justify-center rounded-full bg-ink px-3 text-sm font-medium text-white tabular-nums"
        >
          {page}
        </span>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => change(page + 1)}
          disabled={disabled || page >= total}
          aria-label="Next page"
        >
          <span className="sr-only sm:not-sr-only">Next</span>
          <ChevronRightIcon className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
