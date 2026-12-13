import { motion } from 'framer-motion';
import PageTemplate from '../components/common/PageTemplate/PageTemplate';
import Image from 'next/image';
import {
  MapPinIcon,
  CurrencyDollarIcon,
  ShieldCheckIcon,
  BoltIcon,
} from '@heroicons/react/24/outline';

const sezBenefits = [
  {
    title: 'Tax Incentives',
    description:
      'Corporate tax exemption for the first 5 years of operation, followed by 15% thereafter',
    icon: CurrencyDollarIcon,
  },
  {
    title: 'Duty Free Imports',
    description: 'Duty-free importation of capital equipment and raw materials',
    icon: ShieldCheckIcon,
  },
  {
    title: 'Strategic Location',
    description: 'Access to major transport corridors and regional markets',
    icon: MapPinIcon,
  },
  {
    title: 'Fast-Track Processing',
    description: 'Expedited licensing and permit approvals',
    icon: BoltIcon,
  },
];

const sezLocations = [
  {
    name: 'Victoria Falls',
    description: 'Tourism and Financial Services Hub',
    focus: ['Tourism', 'Financial Services', 'Healthcare'],
    image: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1745323974/Website-Banner-1600-x-700-px-25_apv7ia_shfsgw.jpg',
  },
  {
    name: 'Bulawayo',
    description: 'Industrial and Manufacturing Hub',
    focus: ['Manufacturing', 'Leather Processing', 'Textile Production'],
    image: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1745324827/Conference-Centre-for-UNWTO-General-Assembly-2_waywu2.jpg',
  },
  {
    name: 'Beitbridge',
    description: 'Logistics and Trade Hub',
    focus: ['Logistics', 'Trade', 'Transportation'],
    image: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1745324904/harare-international_mgjcvb.jpg',
  },
];

const sezPermits = [
  {
    title: "Developer's Permit",
    description: 'For developing and operating an SEZ',
    requirements: [
      'Business proposal and development plan',
      'Proof of financial capacity',
      'Environmental impact assessment',
      'Land ownership/lease documentation',
    ],
  },
  {
    title: "Investor's Licence",
    description: 'For conducting business within an SEZ',
    requirements: [
      'Business plan and investment details',
      'Company registration documents',
      'Financial statements/projections',
      'Environmental compliance plan',
    ],
  },
];

const sezRequirements = [
  'Detailed business proposal and investment plan',
  'Company registration documents',
  'Tax clearance certificate',
  'Environmental Impact Assessment (where applicable)',
  'Proof of funding/financial capacity',
  'Land ownership/lease documentation',
  'Development/construction plans',
  'Local authority approval',
];

const sezIncentives = {
  fiscal: [
    '0% Corporate Income Tax - first 5 years',
    '15% Corporate Income Tax thereafter',
    'Duty-free importation of capital equipment',
    'Special Initial Allowance - 50% of cost from year one',
    'Zero VAT on raw materials and equipment',
  ],
  nonFiscal: [
    'One-stop-shop administrative facility',
    'Automatic investment license after 30 days',
    'Residence permits for foreign staff',
    'Permission to maintain FCAs',
    'Exemption from Indigenization Act',
  ],
};

const publicSezs = [
  {
    name: 'Sunway City Harare',
    location: 'Harare',
    focus: 'Hi-tech, light industry, pharmaceuticals',
    status: 'Operational',
  },
  {
    name: 'Victoria Falls',
    location: 'Matabeleland North',
    focus: 'Tourism, financial services',
    status: 'Under development',
  },
  {
    name: 'Belmont-Kelvin-Thorngrove',
    location: 'Bulawayo',
    focus: 'Industrial and manufacturing',
    status: 'Operational',
  },
  {
    name: 'Imvumila',
    location: 'Bulawayo',
    focus: 'Industrial development',
    status: 'Under development',
  },
];

export default function SpecialEconomicZones() {
  return (
    <PageTemplate
      title="Special Economic Zones"
      description="Explore Zimbabwe's Special Economic Zones and their investment opportunities"
    >
      {/* Hero Section */}
      <div className="relative bg-neutral-900/50 backdrop-blur-sm border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-5xl font-bold text-gray-100 mb-4">
              Special Economic Zones
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Strategic investment hubs with attractive incentives and
              world-class infrastructure
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
          className="py-20"
        >
          {/* Overview Section */}
          <div className="mb-16">
            <div className="prose prose-lg dark:prose-invert max-w-none">
              <p className="text-gray-300 leading-relaxed">
                Zimbabwe&apos;s Special Economic Zones (SEZs) are designated
                areas that offer investors premium incentives, world-class
                infrastructure, and streamlined administrative procedures. These
                zones are strategically located across the country to capitalize
                on regional advantages and promote specific industrial sectors.
              </p>
            </div>
          </div>

          {/* Benefits Grid */}
          <div className="py-16">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                SEZ Benefits
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Exclusive advantages for investors in Special Economic Zones
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {sezBenefits.map((benefit) => (
                <div
                  key={benefit.title}
                  className="group bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6 
                           hover:bg-neutral-700 transition-all duration-300 
                           hover:shadow-xl hover:shadow-yellow-500/5 
                           border border-transparent hover:border-yellow-500/10"
                >
                  <benefit.icon className="h-8 w-8 text-yellow-500 mb-4" />
                  <h3 className="text-xl font-bold text-gray-200 mb-2">
                    {benefit.title}
                  </h3>
                  <p className="text-gray-400">{benefit.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* SEZ Locations */}
          <div className="py-16">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                Strategic Locations
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Discover our Special Economic Zones across Zimbabwe
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {sezLocations.map((location) => (
                <div
                  key={location.name}
                  className="group bg-neutral-800/50 backdrop-blur-sm rounded-xl overflow-hidden
                           hover:bg-neutral-700 transition-all duration-300 
                           hover:shadow-xl hover:shadow-yellow-500/5 
                           border border-transparent hover:border-yellow-500/10"
                >
                  <div className="relative h-48">
                    <Image
                      src={location.image}
                      alt={location.name}
                      fill
                      style={{ objectFit: "cover" }}
                      className="transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-gray-200 mb-2">
                      {location.name}
                    </h3>
                    <p className="text-yellow-500 mb-4">
                      {location.description}
                    </p>
                    <div className="space-y-2">
                      {location.focus.map((item) => (
                        <span
                          key={item}
                          className="inline-block mr-2 px-3 py-1 text-sm 
                                   bg-neutral-700/50 text-gray-300 rounded-full"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add new Permits & Licenses Section */}
          <div className="py-16">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                SEZ Permits & Licenses
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Types of permits and licenses available for SEZ operations
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {sezPermits.map((permit) => (
                <div
                  key={permit.title}
                  className="bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6"
                >
                  <h3 className="text-xl font-bold text-yellow-500 mb-4">
                    {permit.title}
                  </h3>
                  <p className="text-gray-300 mb-4">{permit.description}</p>
                  <ul className="space-y-2">
                    {permit.requirements.map((req, index) => (
                      <li
                        key={index}
                        className="flex items-center text-gray-400"
                      >
                        <span className="mr-2">•</span>
                        {req}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Add Requirements Section */}
          <div className="py-16">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                Application Requirements
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Essential documentation needed for SEZ applications
              </p>
            </div>

            <div className="bg-neutral-800/50 backdrop-blur-sm rounded-xl p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {sezRequirements.map((requirement, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <span className="text-yellow-500 font-bold">
                      #{index + 1}
                    </span>
                    <span className="text-gray-300">{requirement}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Add Incentives Section */}
          <div className="py-16">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                SEZ Incentives
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Comprehensive benefits package for SEZ investors
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6">
                <h3 className="text-xl font-bold text-yellow-500 mb-4">
                  Fiscal Incentives
                </h3>
                <ul className="space-y-3">
                  {sezIncentives.fiscal.map((incentive, index) => (
                    <li key={index} className="flex items-center text-gray-300">
                      <span className="mr-2">•</span>
                      {incentive}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6">
                <h3 className="text-xl font-bold text-yellow-500 mb-4">
                  Non-Fiscal Incentives
                </h3>
                <ul className="space-y-3">
                  {sezIncentives.nonFiscal.map((incentive, index) => (
                    <li key={index} className="flex items-center text-gray-300">
                      <span className="mr-2">•</span>
                      {incentive}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Add Public SEZs Section */}
          <div className="py-16">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                Public Special Economic Zones
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Government-owned SEZs across Zimbabwe
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {publicSezs.map((sez) => (
                <div
                  key={sez.name}
                  className="bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6"
                >
                  <h3 className="text-lg font-bold text-yellow-500 mb-2">
                    {sez.name}
                  </h3>
                  <div className="space-y-2 text-sm">
                    <p className="text-gray-300">
                      <span className="text-gray-400">Location:</span>{' '}
                      {sez.location}
                    </p>
                    <p className="text-gray-300">
                      <span className="text-gray-400">Focus:</span> {sez.focus}
                    </p>
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-xs ${
                        sez.status === 'Operational'
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-yellow-500/20 text-yellow-400'
                      }`}
                    >
                      {sez.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.section>
      </div>
    </PageTemplate>
  );
}
