import Layout from '../Layout/layout';
import Seo from '../Seo';

export default function PageTemplate({ title, description, children }) {
  return (
    <Layout>
      <Seo title={title} description={description} />
      <div className="max-w-[75rem] px-4 pt-24 pb-10 sm:px-6 lg:px-8 lg:pt-28 lg:pb-14 mx-auto">
        {children}
      </div>
    </Layout>
  );
}
