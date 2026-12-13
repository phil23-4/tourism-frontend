export default function Pagination({ currentPage, totalPages, onPageChange }) {
  const baseButton =
    'inline-flex min-h-10 min-w-10 items-center justify-center gap-x-2 rounded-full border border-[#e3dfd7] bg-white px-2.5 py-2 text-sm text-ink transition hover:border-ink disabled:pointer-events-none disabled:opacity-40';

  return (
    <nav
      className="flex justify-between items-center gap-x-1"
      aria-label="Pagination"
    >
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        type="button"
        className={baseButton}
        aria-label="Previous page"
      >
        <svg
          className="shrink-0 size-3.5"
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m15 18-6-6 6-6"></path>
        </svg>
        <span aria-hidden="true" className="hidden sm:block">
          Previous
        </span>
      </button>
      <div className="flex items-center gap-x-1">
        <span
          aria-current="page"
          className="flex min-h-10 min-w-10 items-center justify-center rounded-full bg-ink px-3 py-2 text-sm font-medium text-white"
        >
          {currentPage}
        </span>
        <span className="flex min-h-10 items-center justify-center px-1.5 py-2 text-sm text-ink-muted">
          of
        </span>
        <span className="flex min-h-10 items-center justify-center px-1.5 py-2 text-sm text-ink-muted">
          {totalPages}
        </span>
      </div>
      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className={baseButton}
        aria-label="Next page"
      >
        <span aria-hidden="true" className="hidden sm:block">
          Next
        </span>
        <svg
          className="shrink-0 size-3.5"
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m9 18 6-6-6-6"></path>
        </svg>
      </button>
    </nav>
  );
}
