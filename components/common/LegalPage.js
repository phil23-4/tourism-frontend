import Layout from './Layout/layout';
import Seo from './Seo';

export default function LegalPage({ title, description, children }) {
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
          <article className="prose prose-lg max-w-3xl">{children}</article>
        </div>
      </div>
    </Layout>
  );
}
