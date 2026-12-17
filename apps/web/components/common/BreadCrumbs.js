import Link from 'next/link';

export default function items({
  items,
  additionalItem,
  additionalItem2,
  currentName,
}) {
  return (
    <nav aria-label="Breadcrumb">
      <ol
        role="list"
        className="flex flex-wrap items-center gap-x-2 gap-y-1"
      >
        {items.map((breadcrumb) => (
          <li key={breadcrumb.id}>
            <div className="flex items-center">
              <Link href={breadcrumb.href} className="text-[0.8125rem] font-medium text-ink-muted transition-colors hover:text-ink">
                  {breadcrumb.name}
                </Link>
              <svg
                width={16}
                height={20}
                viewBox="0 0 16 20"
                fill="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="h-4 w-4 text-[#b7b2a8]"
              >
                <path d="M5.697 4.34L8.98 16.532h1.327L7.025 4.341H5.697z" />
              </svg>
            </div>
          </li>
        ))}
        {additionalItem && (
          <li>
            <div className="flex items-center">
              <Link href={`/attractions/${additionalItem.slug}`} className="text-[0.8125rem] font-medium text-ink-muted transition-colors hover:text-ink">
                  {additionalItem.attractionName}
                </Link>
              <svg
                width={16}
                height={20}
                viewBox="0 0 16 20"
                fill="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="h-4 w-4 text-[#b7b2a8]"
              >
                <path d="M5.697 4.34L8.98 16.532h1.327L7.025 4.341H5.697z" />
              </svg>
            </div>
          </li>
        )}
        {additionalItem2 && (
          <li>
            <div className="flex items-center">
              <Link href={`/tours`} className="text-[0.8125rem] font-medium text-ink-muted transition-colors hover:text-ink">
                  {additionalItem2}
                </Link>
              <svg
                width={16}
                height={20}
                viewBox="0 0 16 20"
                fill="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="h-4 w-4 text-[#b7b2a8]"
              >
                <path d="M5.697 4.34L8.98 16.532h1.327L7.025 4.341H5.697z" />
              </svg>
            </div>
          </li>
        )}
        <li className="text-sm">
          <span className="text-[0.8125rem] text-ink-muted" aria-current="page">
            {currentName}
          </span>
        </li>
      </ol>
    </nav>
  );
}
