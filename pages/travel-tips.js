import PageTemplate from '../components/common/PageTemplate/PageTemplate';

export default function TravelTips() {
  return (
    <PageTemplate
      title="Travel Tips"
      description="Essential travel tips for visiting Zimbabwe"
    >
      <div className="prose prose-lg dark:prose-invert max-w-none">
        <h1 className="text-3xl font-bold mb-6">Travel Tips</h1>
        {/* Add your content here */}
      </div>
    </PageTemplate>
  );
}
