import PageTemplate from '../components/common/PageTemplate/PageTemplate';
import Link from 'next/link';
import { motion } from 'framer-motion';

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
      {/* Hero Section */}
      <div className="relative bg-neutral-900/50 backdrop-blur-sm border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-5xl font-bold text-gray-100 mb-4">
              Visa Information
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Everything you need to know about visiting Zimbabwe
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
          className="py-20"
        >
          {/* Introduction Card */}
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-sm font-medium mb-4">
              Plan Your Visit
            </span>
            <h2 className="text-4xl font-bold text-gray-200 mb-4">
              Visa Requirements
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Zimbabwe operates a three-tier visa regime system. The requirement
              to obtain a visa depends on your nationality and purpose of visit.
            </p>
          </div>

          {/* Visa Categories */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {Object.values(visaCategories).map((category) => (
              <div
                key={category.title}
                className="group bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6 
                         hover:bg-neutral-700 transition-all duration-300 
                         hover:shadow-xl hover:shadow-yellow-500/5 
                         border border-transparent hover:border-yellow-500/10"
              >
                <h3 className="text-xl font-bold text-gray-200 mb-4 group-hover:text-yellow-500 transition-colors duration-300">
                  {category.title}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {category.countries.map((country) => (
                    <span
                      key={country}
                      className="inline-flex items-center px-3 py-1 rounded-full 
                               text-sm font-medium bg-yellow-500/10 text-yellow-500"
                    >
                      {country}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Application Process */}
          <div className="mt-20">
            <div className="text-center mb-12">
              <span className="inline-block px-4 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-sm font-medium mb-4">
                How to Apply
              </span>
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                Application Process
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Follow these steps to obtain your Zimbabwe visa
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Required Documents */}
              <div
                className="group bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6 
                            hover:bg-neutral-700 transition-all duration-300 
                            hover:shadow-xl hover:shadow-yellow-500/5 
                            border border-transparent hover:border-yellow-500/10"
              >
                <h3 className="text-xl font-bold text-gray-200 mb-4 group-hover:text-yellow-500 transition-colors duration-300">
                  Required Documents
                </h3>
                <ul className="space-y-3 text-gray-300">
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

              {/* Visa Fees */}
              <div
                className="group bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6 
                            hover:bg-neutral-700 transition-all duration-300 
                            hover:shadow-xl hover:shadow-yellow-500/5 
                            border border-transparent hover:border-yellow-500/10"
              >
                <h3 className="text-xl font-bold text-gray-200 mb-4 group-hover:text-yellow-500 transition-colors duration-300">
                  Visa Fees
                </h3>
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
          </div>

          {/* Contact Information */}
          <div className="mt-20">
            <div className="text-center mb-12">
              <span className="inline-block px-4 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-sm font-medium mb-4">
                Get in Touch
              </span>
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                Contact Information
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Need assistance? Contact the Department of Immigration Control
              </p>
            </div>

            <div
              className="group bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6 
                          hover:bg-neutral-700 transition-all duration-300 
                          hover:shadow-xl hover:shadow-yellow-500/5 
                          border border-transparent hover:border-yellow-500/10
                          max-w-2xl mx-auto"
            >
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
          </div>
        </motion.section>
      </div>
    </PageTemplate>
  );
}
