import Link from 'next/link';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';

export default function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  linkLabel,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between ${className}`}
    >
      <div className="max-w-2xl">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="display-sm mt-3">{title}</h2>
        {description ? (
          <p className="mt-3 max-w-xl text-[0.9375rem] leading-7 text-ink-soft">
            {description}
          </p>
        ) : null}
      </div>
      {href && linkLabel ? (
        <Link href={href} className="link-arrow shrink-0">
          {linkLabel}
          <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}
