import { ChevronDownIcon } from '@heroicons/react/24/outline';
import Layout from './Layout/layout';
import Seo from './Seo';

function TocLinks({ sections }) {
  return (
    <ul className="mt-3 space-y-0.5 border-l border-[#ebe8e1]">
      {sections.map((section) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className="-ml-px block border-l border-transparent py-1.5 pl-4 text-sm leading-5 text-ink-soft transition hover:border-ink hover:text-ink"
          >
            {section.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function LegalPage({ title, description, sections = [], children }) {
  const hasToc = sections.length > 0;

  return (
    <Layout>
      <Seo title={title} description={description} />

      <div className="pt-[72px]">
        <header className="border-b border-[#ebe8e1] bg-[#fbfaf7]">
          <div className="wrap py-14 sm:py-18 lg:py-20">
            <p className="eyebrow">Legal</p>
            <h1 className="display-sm mt-4 max-w-3xl">{title}</h1>
            <p className="mt-4 text-sm text-ink-muted">Last updated: 13 December 2026</p>
          </div>
        </header>

        <div className="wrap py-14 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-16">
            <div className="min-w-0">
              {hasToc ? (
                <details className="group mb-10 rounded-2xl border border-[#ebe8e1] bg-white lg:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                    On this page
                    <ChevronDownIcon
                      className="h-4 w-4 text-ink-muted transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <nav aria-label="On this page" className="border-t border-[#ebe8e1] px-5 py-4">
                    <TocLinks sections={sections} />
                  </nav>
                </details>
              ) : null}

              <article className="prose prose-lg max-w-3xl [&_h2]:scroll-mt-28 [&_h3]:scroll-mt-28">
                {children}
              </article>
            </div>

            {hasToc ? (
              <aside className="hidden lg:block">
                <nav aria-label="On this page" className="sticky top-24">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    On this page
                  </p>
                  <TocLinks sections={sections} />
                </nav>
              </aside>
            ) : null}
          </div>
        </div>
      </div>
    </Layout>
  );
}
