import PageTemplate from '../components/common/PageTemplate/PageTemplate';

export default function Weather() {
  return (
    <PageTemplate
      title="Weather Guide"
      description="Zimbabwe weather information and climate guide"
    >
      <div className="prose prose-lg dark:prose-invert max-w-none">
        <h1 className="text-3xl font-bold mb-6">Weather Guide</h1>
        {/* Add your content here */}
      </div>
    </PageTemplate>
  );
}
