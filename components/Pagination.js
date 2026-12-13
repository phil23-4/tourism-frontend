export default function Pagination({ currentPage, totalPages, onPageChange }) {
  const baseButton =
    'min-h-9 min-w-9 py-2 px-2.5 inline-flex justify-center items-center gap-x-2 text-sm rounded-lg text-gray-200 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 disabled:opacity-50 disabled:pointer-events-none';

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
          className="min-h-9 min-w-9 flex justify-center items-center border border-gray-600 text-gray-100 py-2 px-3 text-sm rounded-lg"
        >
          {currentPage}
        </span>
        <span className="min-h-9 flex justify-center items-center text-gray-400 py-2 px-1.5 text-sm">
          of
        </span>
        <span className="min-h-9 flex justify-center items-center text-gray-400 py-2 px-1.5 text-sm">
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
