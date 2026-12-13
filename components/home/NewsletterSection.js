import NewsletterForm from '../common/NewsletterForm';

export default function NewsletterSection() {
  return (
    <section className="px-4 pb-20 pt-4 sm:px-6 sm:pb-24 lg:px-12">
      <div className="mx-auto max-w-[1400px] overflow-hidden rounded-[2rem] bg-[#eee8dc] px-6 py-16 text-center sm:px-12 sm:py-20 lg:py-24">
        <p className="eyebrow justify-center">Travel notes</p>
        <h2 className="display-sm mx-auto mt-4 max-w-2xl">
          A quieter kind of travel inspiration.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-ink-soft">
          Safari seasons, new tours and the places Zimbabweans go when the
          crowds leave. One considered email a month.
        </p>
        <div className="mt-8 flex justify-center">
          <NewsletterForm variant="section" source="homepage" />
        </div>
        <p className="mt-4 text-xs text-ink-muted">
          No noise. Unsubscribe whenever you like.
        </p>
      </div>
    </section>
  );
}
