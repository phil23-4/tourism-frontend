import Link from 'next/link';
import { useRouter } from 'next/router';

const TABS = [
  { href: '/reviews', label: 'Reviews' },
  { href: '/reviews/reports', label: 'Reports' },
];

function isActive(pathname, href) {
  if (href === '/reviews/reports') {
    return pathname === '/reviews/reports' || pathname.startsWith('/reviews/reports/');
  }

  return pathname === '/reviews' || pathname.startsWith('/reviews/');
}

export default function ReviewTabs() {
  const router = useRouter();

  return (
    <nav
      aria-label="Review sections"
      className="inline-flex items-center gap-1 rounded-full border border-line-soft bg-paper p-1"
    >
      {TABS.map((tab) => {
        const active = isActive(router.pathname, tab.href);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={`inline-flex h-9 items-center rounded-full px-4 text-[13px] font-medium transition-colors ${
              active
                ? 'bg-ink text-white'
                : 'text-ink-soft hover:bg-surface-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
