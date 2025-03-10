import PageTemplate from '../components/common/PageTemplate/PageTemplate';
import Link from 'next/link';

const VisaCategory = ({ title, countries }) => (
  <div className="mb-8 p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
    <h3 className="text-xl font-semibold mb-4">{title}</h3>
    <div className="flex flex-wrap gap-2">
      {countries.map((country) => (
        <span
          key={country}
          className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
        >
          {country}
        </span>
      ))}
    </div>
  </div>
);

export default function VisaInformation() {
  const visaCategories = {
    categoryA: {
      title: 'Category A: Visa Free Entry',
      countries: [
        'Hong Kong',
        'Jamaica',
        'Malaysia',
        'Singapore',
        'Zambia',
        'Ghana',
        'Uganda',
        'Tanzania',
        'Botswana',
        // Add more countries
      ],
    },
    categoryB: {
      title: 'Category B: Visa on Arrival',
      countries: [
        'United Kingdom',
        'United States',
        'Canada',
        'Australia',
        'Germany',
        'France',
        'Italy',
        'Spain',
        'Japan',
        // Add more countries
      ],
    },
    categoryC: {
      title: 'Category C: Visa Required Before Travel',
      countries: [
        'Iraq',
        'Syria',
        'Afghanistan',
        'Albania',
        'Romania',
        // Add more countries
      ],
    },
  };

  return (
    <PageTemplate
      title="Visa Information"
      description="Visa requirements and information for Zimbabwe"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="prose prose-lg dark:prose-invert max-w-none">
          <h1 className="text-4xl font-bold mb-8">Visa Information</h1>

          {/* Introduction */}
          <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-6 mb-12">
            <p className="text-lg mb-4">
              Zimbabwe operates a three-tier visa regime system. The requirement
              to obtain a visa depends on your nationality and the purpose of
              your visit.
            </p>
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              <span>
                Visa fees and requirements may change. Please verify with
                official sources.
              </span>
            </div>
          </div>

          {/* Visa Categories */}
          <section className="mb-16">
            <h2 className="text-2xl font-semibold mb-6">Visa Categories</h2>
            {Object.values(visaCategories).map((category) => (
              <VisaCategory
                key={category.title}
                title={category.title}
                countries={category.countries}
              />
            ))}
          </section>

          {/* Application Process */}
          <section className="mb-16">
            <h2 className="text-2xl font-semibold mb-6">
              Visa Application Process
            </h2>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
                <h3 className="text-xl font-semibold mb-4">
                  Required Documents
                </h3>
                <ul className="space-y-3 text-gray-600 dark:text-gray-400">
                  <li className="flex items-center gap-2">
                    <svg
                      className="w-5 h-5 text-green-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Valid passport with at least 6 months validity
                  </li>
                  <li className="flex items-center gap-2">
                    <svg
                      className="w-5 h-5 text-green-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Completed visa application form
                  </li>
                  <li className="flex items-center gap-2">
                    <svg
                      className="w-5 h-5 text-green-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Recent passport-sized photographs
                  </li>
                  <li className="flex items-center gap-2">
                    <svg
                      className="w-5 h-5 text-green-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Proof of sufficient funds
                  </li>
                  <li className="flex items-center gap-2">
                    <svg
                      className="w-5 h-5 text-green-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Return ticket or travel itinerary
                  </li>
                </ul>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
                <h3 className="text-xl font-semibold mb-4">Visa Fees</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-gray-200 dark:border-gray-700">
                    <span>Single Entry Visa</span>
                    <span className="font-semibold">US $30</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-gray-200 dark:border-gray-700">
                    <span>Double Entry Visa</span>
                    <span className="font-semibold">US $45</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-gray-200 dark:border-gray-700">
                    <span>Multiple Entry Visa</span>
                    <span className="font-semibold">US $55</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Additional Information */}
          <section className="mb-16">
            <h2 className="text-2xl font-semibold mb-6">
              Additional Information
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
              <div className="space-y-4">
                <p>For more information, please contact:</p>
                <div className="space-y-2">
                  <p className="font-medium">
                    Department of Immigration Control
                  </p>
                  <p>Linquenda House</p>
                  <p>Corner Seventh Street / Central Avenue</p>
                  <p>P. O. Box CY 342</p>
                  <p>Causeway, Harare</p>
                  <p>Zimbabwe</p>
                </div>
                <div className="pt-4">
                  <Link href="https://www.evisa.gov.zw">
                    <a className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-500">
                      Visit e-Visa Portal
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                        />
                      </svg>
                    </a>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </PageTemplate>
  );
}
