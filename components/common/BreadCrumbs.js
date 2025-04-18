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
        className="max-w-2xl mx-auto px-4 flex items-center space-x-2 sm:px-6 lg:max-w-7xl lg:px-8"
      >
        {items.map((breadcrumb) => (
          <li key={breadcrumb.id}>
            <div className="flex items-center">
              <Link href={breadcrumb.href}>
                <a className="mr-2 text-sm font-medium text-gray-200">
                  {breadcrumb.name}
                </a>
              </Link>
              <svg
                width={16}
                height={20}
                viewBox="0 0 16 20"
                fill="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="w-4 h-5 text-gray-300"
              >
                <path d="M5.697 4.34L8.98 16.532h1.327L7.025 4.341H5.697z" />
              </svg>
            </div>
          </li>
        ))}
        {additionalItem && (
          <li>
            <div className="flex items-center">
              <Link href={`/attractions/${additionalItem.slug}`}>
                <a className="mr-2 text-sm font-medium text-gray-200">
                  {additionalItem.attractionName}
                </a>
              </Link>
              <svg
                width={16}
                height={20}
                viewBox="0 0 16 20"
                fill="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="w-4 h-5 text-gray-300"
              >
                <path d="M5.697 4.34L8.98 16.532h1.327L7.025 4.341H5.697z" />
              </svg>
            </div>
          </li>
        )}
        {additionalItem2 && (
          <li>
            <div className="flex items-center">
              <Link href={`/tours`}>
                <a className="mr-2 text-sm font-medium text-gray-200">
                  {additionalItem2}
                </a>
              </Link>
              <svg
                width={16}
                height={20}
                viewBox="0 0 16 20"
                fill="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="w-4 h-5 text-gray-300"
              >
                <path d="M5.697 4.34L8.98 16.532h1.327L7.025 4.341H5.697z" />
              </svg>
            </div>
          </li>
        )}
        <li className="text-sm">
          <span className="font-medium text-gray-500" aria-current="page">
            {currentName}
          </span>
        </li>
      </ol>
    </nav>
  );
}
