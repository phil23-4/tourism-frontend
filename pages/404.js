import Link from 'next/link';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import SectionHeading from '../components/common/SectionHeading';
import PlaceCard from '../components/common/PlaceCard';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';

export default function NotFound() {
  return (
    <Layout>
      <Seo
        title="Page not found"
        description="The page you were looking for does not exist. Browse Zimbabwe attractions and tours instead."
        noindex
      />

      <div className="pt-[72px]">
        <section className="border-b border-[#ebe8e1] bg-[#f7f6f2]">
          <div className="wrap grid gap-10 py-14 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-20">
            <div>
              <p className="eyebrow">Page not found</p>
              <h1 className="display-sm mt-4 max-w-2xl">This path doesn&apos;t exist.</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
                The link may be out of date, or the page may have moved. Start
                again from somewhere real.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/" className="btn-dark">
                  Back to homepage
                </Link>
                <Link href="/attractions" className="btn-outline">
                  Browse attractions
                </Link>
              </div>
            </div>

            <div className="flex items-center justify-center lg:justify-end">
              <p
                className="select-none text-[8rem] font-semibold leading-none tracking-[-0.08em] text-[#e3ded4] sm:text-[11rem]"
                aria-hidden="true"
              >
                404
              </p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <SectionHeading
              eyebrow="Try instead"
              title="Somewhere worth going."
              description="These pages are live and ready to explore."
            />

            <div className="mt-10 grid gap-6 sm:grid-cols-3">
              <PlaceCard
                href="/attractions"
                image="/images/home/savannah.jpg"
                title="Attractions"
                badge="Places"
                meta="Waterfalls, wildlife areas and heritage sites across Zimbabwe."
                aspect="aspect-[4/3]"
              />
              <PlaceCard
                href="/tours"
                image="/images/plan/aircraft.jpg"
                title="Tours & experiences"
                badge="Experiences"
                meta="Small-group safaris, river days and city walks led by local guides."
                aspect="aspect-[4/3]"
              />
              <PlaceCard
                href="/plan"
                image="/images/plan/terminal.jpg"
                title="Plan your trip"
                badge="Practical"
                meta="Build a day-by-day plan, then check getting here, visas and seasons."
                aspect="aspect-[4/3]"
              />
            </div>

            <p className="mt-8 text-xs text-ink-muted">
              Found a broken link?{' '}
              <Link href="/contact" className="underline underline-offset-2 hover:text-ink">
                Let us know
              </Link>
              <ArrowUpRightIcon className="ml-1 inline h-3 w-3" aria-hidden="true" />
            </p>
          </div>
        </section>
      </div>
    </Layout>
  );
}
