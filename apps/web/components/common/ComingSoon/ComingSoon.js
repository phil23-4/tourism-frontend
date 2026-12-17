import Link from 'next/link';
import Layout from '../Layout/layout';
import Seo from '../Seo';
import EditorialHero from '../EditorialHero';
import SectionHeading from '../SectionHeading';
import PlaceCard from '../PlaceCard';

// Used by routes that are intentionally not built yet. They are de-indexed and
// not linked from the primary navigation. The page still gives visitors a way
// forward instead of a dead end.
export default function ComingSoon({ title, description }) {
  return (
    <Layout>
      <Seo title={title} description={description} noindex />

      <div className="pt-[72px]">
        <EditorialHero
          eyebrow="Coming soon"
          title={title}
          description={description}
          image="/images/home/hero.jpg"
          imageAlt="Acacia trees on the Zimbabwean savannah at sunset"
        >
          <Link href="/attractions" className="btn-dark">
            Explore what&apos;s live
          </Link>
          <Link href="/contact" className="btn-outline">
            Suggest a resource
          </Link>
        </EditorialHero>

        <section className="section">
          <div className="wrap">
            <SectionHeading
              eyebrow="While you wait"
              title="Start with what is ready."
              description="We would rather publish this properly than publish a placeholder. In the meantime, these pages are complete and worth your time."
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
              Something specific you would like to see here?{' '}
              <Link href="/contact" className="underline underline-offset-2 hover:text-ink">
                Tell us
              </Link>
              .
            </p>
          </div>
        </section>
      </div>
    </Layout>
  );
}
