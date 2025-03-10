import PageTemplate from '../components/common/PageTemplate/PageTemplate';

export default function Terms() {
  return (
    <PageTemplate
      title="Terms & Conditions"
      description="Visit Zimbabwe's terms and conditions of use. Understanding your rights and responsibilities when using our services."
    >
      <div className="prose prose-lg dark:prose-invert max-w-none">
        <h1 className="text-3xl font-bold mb-6">Terms and Conditions</h1>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing and using this website (www.zimbabwetourism.net), you
            accept and agree to be bound by the terms and provision of this
            agreement.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">2. Use License</h2>
          <ul className="list-disc pl-6">
            <li>
              Permission is granted to temporarily download one copy of the
              materials for personal, non-commercial transitory viewing only.
            </li>
            <li>This is the grant of a license, not a transfer of title.</li>
            <li>
              This license shall automatically terminate if you violate any of
              these restrictions.
            </li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">3. Disclaimer</h2>
          <p>
            The materials on Visit Zimbabwe&apos;s website are provided on an
            &apos;as is&apos; basis. Visit Zimbabwe makes no warranties,
            expressed or implied, and hereby disclaims and negates all other
            warranties including, without limitation, implied warranties or
            conditions of merchantability, fitness for a particular purpose, or
            non-infringement of intellectual property or other violation of
            rights.
          </p>
        </section>

        {/* Add more sections as needed */}
      </div>
    </PageTemplate>
  );
}
