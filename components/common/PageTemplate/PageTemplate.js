import Layout from '../Layout/layout';
import Seo from '../Seo';

export default function PageTemplate({ title, description, children }) {
  return (
    <Layout>
      <Seo title={title} description={description} />
      <div className="mx-auto max-w-[80rem] px-5 pb-20 pt-[104px] sm:px-8 lg:px-12 lg:pb-24 lg:pt-[124px]">
        {children}
      </div>
    </Layout>
  );
}
