'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

// The global navbar is 72px tall; this bar sticks directly beneath it. The
// marker adds the section nav's own height so the active link changes as a
// heading passes under the sticky bar.
const ACTIVE_MARKER = 72 + 60 + 24;

function StickyBarLink({ cta, className }) {
  if (cta.href.startsWith('#')) {
    return (
      <a href={cta.href} className={className}>
        {cta.label}
      </a>
    );
  }

  return (
    <Link href={cta.href} className={className}>
      {cta.label}
    </Link>
  );
}

export default function DetailSectionNav({ sections = [], cta }) {
  const [activeId, setActiveId] = useState(sections[0]?.id || '');
  const sectionKey = sections.map((section) => section.id).join('|');

  useEffect(() => {
    const ids = sectionKey ? sectionKey.split('|') : [];
    if (ids.length === 0) return undefined;

    const updateActive = () => {
      let current = ids[0];

      for (const id of ids) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= ACTIVE_MARKER) {
          current = id;
        }
      }

      setActiveId(current);
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive);

    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
    };
  }, [sectionKey]);

  if (sections.length === 0) return null;

  return (
    <>
      <div className="sticky top-[72px] z-40 mt-10 border-y border-[#ebe8e1] bg-white/95 backdrop-blur">
        <div className="wrap">
          <nav
            aria-label="On this page"
            className="-mx-1 flex gap-1 overflow-x-auto py-2.5"
          >
            {sections.map((section) => {
              const active = section.id === activeId;

              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  aria-current={active ? 'location' : undefined}
                  className={`shrink-0 rounded-full px-4 py-2 text-[0.8125rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 ${
                    active
                      ? 'bg-ink text-white'
                      : 'text-ink-soft hover:bg-[#f3f1eb] hover:text-ink'
                  }`}
                >
                  {section.label}
                </a>
              );
            })}
          </nav>
        </div>
      </div>

      {cta ? (
        <div
          role="region"
          aria-label={cta.regionLabel || 'Page action'}
          className="fixed inset-x-0 bottom-0 z-[90] border-t border-[#e3dfd7] bg-white/95 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden"
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
        >
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 pt-3 sm:px-6">
            <div className="min-w-0">
              {cta.meta ? (
                <p className="truncate text-sm font-semibold text-ink">
                  {cta.meta}
                </p>
              ) : null}
              {cta.note ? (
                <p className="truncate text-xs text-ink-muted">{cta.note}</p>
              ) : null}
            </div>
            <StickyBarLink
              cta={cta}
              className={`shrink-0 ${
                cta.tone === 'accent' ? 'btn-accent' : 'btn-dark'
              } btn-sm`}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
