import Layout from '../Layout/layout';
import Seo from '../Seo';

export default function PageTemplate({ title, description, children }) {
  return (
    <Layout>
      <Seo title={title} description={description} />
      <div className="max-w-[75rem] px-4 py-10 sm:px-6 lg:px-8 lg:py-14 mx-auto">
        {children}
      </div>
    </Layout>
  );
}
