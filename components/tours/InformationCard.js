export default function Information({ item, index }) {
  return (
    <a
      key={index}
      className="group flex flex-col bg-white border border-gray-200 shadow-2xs rounded-xl hover:shadow-md focus:outline-hidden focus:shadow-md transition dark:bg-neutral-900 dark:border-neutral-800"
      href="#"
    >
      <div className="p-4 md:p-5">
        <div className="flex gap-x-5">
          <svg
            className="mt-1 shrink-0 size-5 text-gray-800 dark:text-neutral-200"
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
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <path d="M12 17h.01" />
          </svg>

          <div className="grow">
            <h3 className="group-hover:text-yellow-600 font-semibold text-gray-800 dark:group-hover:text-neutral-400 dark:text-neutral-200">
              {item.name}
            </h3>
            <p className="text-sm text-gray-500 dark:text-neutral-500 line-clamp-3">
              {item.description}
            </p>
          </div>
        </div>
      </div>
    </a>
  );
}
