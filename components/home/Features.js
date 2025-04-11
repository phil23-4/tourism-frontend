import {
  MapIcon,
  UserGroupIcon,
  ShieldCheckIcon,
} from '@heroicons/react/outline';

const features = [
  {
    name: 'Best Destinations',
    description:
      'Experience the most breathtaking locations Zimbabwe has to offer.',
    icon: MapIcon,
  },
  {
    name: 'Expert Guides',
    description:
      'Travel with experienced local guides who know every hidden gem.',
    icon: UserGroupIcon,
  },
  {
    name: 'Safe Travel',
    description: '100% secure booking and travel experience guaranteed.',
    icon: ShieldCheckIcon,
  },
];

export default function Features() {
  return (
    <section className="py-24 bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-200 sm:text-4xl">
            Why Choose Us
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-400">
            Experience the best of Zimbabwe with our premium travel services
          </p>
        </div>

        <div className="mt-20">
          <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.name}
                className="group relative bg-gray-800/50 rounded-lg p-8 hover:bg-gray-800 transition-colors"
              >
                <div className="absolute -inset-0.5 bg-gradient-to-r from-yellow-600 to-yellow-400 rounded-lg opacity-0 group-hover:opacity-20 transition-opacity" />
                <div className="relative">
                  <div className="inline-flex items-center justify-center rounded-md bg-yellow-600/10 p-3">
                    <feature.icon
                      className="h-6 w-6 text-yellow-500"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-6 text-xl font-medium text-gray-200">
                    {feature.name}
                  </h3>
                  <p className="mt-2 text-base text-gray-400">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
