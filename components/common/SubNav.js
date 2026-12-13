import Link from 'next/link';

export default function SubNav({ label, links = [], activeHref }) {
  return (
    <nav aria-label={label} className="border-b border-[#ebe8e1] bg-white">
      <div className="wrap flex flex-wrap gap-2 py-3">
        {links.map((link) => {
          const active = link.href === activeHref;
          if (active) {
            return (
              <span
                key={link.href}
                aria-current="page"
                className="shrink-0 rounded-full bg-ink px-4 py-2 text-[0.8125rem] font-medium text-white"
              >
                {link.name}
              </span>
            );
          }
          return (
            <Link
              key={link.href}
              href={link.href}
              className="shrink-0 rounded-full px-4 py-2 text-[0.8125rem] font-medium text-ink-soft transition hover:bg-[#f3f1eb] hover:text-ink"
            >
              {link.name}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
