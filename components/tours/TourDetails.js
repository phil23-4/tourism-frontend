import { useMemo } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import Information from './InformationCard';
import TourGuidesInfo from './TourGuidesInfo';
import { getTourPricing } from '../../lib/pricing';
import BookingInquiryForm from './BookingInquiryForm';

const amenitiesData = [
  {
    name: 'Free Cancellation',
    description: 'Cancel up to 24 hours in advance for a full refund.',
    icon: '/icons/svg/close-circle.svg',
  },
  {
    name: 'Free Wi-Fi',
    description: 'Stay connected with complimentary Wi-Fi access.',
    icon: 'https://example.com/icon2.png',
  },
  {
    name: 'Airport Transfer',
    description: 'Convenient airport pickup and drop-off services.',

    icon: 'https://example.com/icon3.png',
  },
  {
    name: 'Photography',
    description:
      'Capture your memories with professional photography services.',
    icon: 'https://example.com/icon4.png',
  },
  {
    name: 'Local Snacks',
    description: 'Enjoy complimentary local snacks during the tour.',
    icon: 'https://example.com/icon5.png',
  },
  {
    name: 'Guided Tours',
    description: 'Expert local guides to enhance your experience.',
    icon: 'https://example.com/icon6.png',
  },
];

const addionalInfo = [
  {
    name: 'Not recommended for travelers with back problems and pregnant',
  },
  {
    name: 'No heart problems or other serious medical conditions',
  },
  {
    name: 'Travelers required to have a moderate physical fitness level',
  },
  {
    name: 'Confirmation will be received at time of booking',
  },
  {
    name: 'The minimum age specified to take part in the tour is 6 years to 50 years',
  },
  {
    name: 'Children under 16 years of age must be accompanied by their parents or a known adult.',
  },
];

const TourMapSection = dynamic(() => import('./TourMapSection'), {
  ssr: false,
  loading: () => (
    <div
      className="mt-6 h-[400px] w-full animate-pulse rounded-2xl bg-neutral-800"
      aria-hidden="true"
    />
  ),
});

export default function TourDetails({ tour }) {
  const pricing = getTourPricing(tour);

  const bounds = useMemo(() => {
    if (!tour.locations.length) return null;

    const coordinates = tour.locations.map((loc) => loc.coordinates);
    const lngs = coordinates.map((coord) => coord[0]);
    const lats = coordinates.map((coord) => coord[1]);

    return [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ];
  }, [tour.locations]);

  return (
    <div className="relative max-w-7xl overflow-hidden px-6 py-14 sm:py-16 lg:overflow-visible lg:px-8">
      <div className="mx-auto grid max-w-2xl grid-cols-1 gap-x-8 gap-y-16 lg:mx-0 lg:max-w-none lg:grid-cols-3 lg:items-start lg:gap-y-10">
        {/* Main content - Takes up 2/3 */}
        <div className="lg:col-span-2">
          <div className="lg:max-w-full">
            <div className="mt-10 lg:mt-0">
              <h2 className="text-2xl font-bold tracking-tight border-b pb-12 border-gray-700 text-gray-300">
                {tour.summary}
              </h2>

              {/* Description Section */}
              <div className="mt-4">
                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                  Description
                </h2>
                <div className="mt-8 text-base/7 text-gray-200 border-b pb-12 border-gray-700">
                  {tour.description}
                </div>
              </div>

              {/* What You'll Do Section */}
              <div className="mt-4 border-b pb-12 border-gray-700">
                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                  What You&apos;ll do
                </h2>
                {/* Timeline */}

                <div className="grid grid-cols-1 lg:grid-cols-3 mt-6 gap-4">
                  {tour.locations.map((location, index) => (
                    <Information
                      key={`${location.day}-${index}`}
                      index={index}
                      item={{
                        name: location.day,
                        description: location.description,
                      }}
                    />
                  ))}
                </div>

                {/* End Timeline */}
              </div>

              {/* Amenities Section */}
              <div className="mt-4  border-b pb-12 border-gray-700">
                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                  Amenities
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 mt-6 gap-4">
                  {amenitiesData.map((amenity, index) => (
                    <Information key={amenity.name || index} index={index} item={amenity} />
                  ))}
                </div>
              </div>

              {/* Tour Guide Information */}
              <div className="mt-4 border-b pb-12 border-gray-700">
                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                  Tour Guide Information
                </h2>

                {tour.guides && tour.guides.length > 0 ? (
                  tour.guides.map((guide) => (
                    <TourGuidesInfo
                      guide={guide}
                      key={guide.id || guide.username}
                    />
                  ))
                ) : (
                  <p className="mt-4 text-sm text-gray-400">
                    Guide information will be available soon.
                  </p>
                )}
              </div>

              {/* Map Section */}
              <div className="mt-4 border-b pb-12 border-gray-700">
                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                  Where we&apos;ll meet
                </h2>
                <TourMapSection tour={tour} bounds={bounds} />
              </div>

              {/* Photo Gallery */}
              <div className="mt-4 border-b pb-12 border-gray-700">
                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                  Photo Gallery
                </h2>
                <div className="grid mt-12 grid-cols-1 md:grid-cols-2 gap-4">
                  {(tour.images || []).map((image, index) => (
                    <div
                      key={index}
                      className="group block relative overflow-hidden rounded-lg"
                    >
                      <Image
                        className="w-full size-40 object-cover group-hover:scale-105 transition-all duration-300 rounded-2xl bg-neutral-800"
                        src={image.url}
                        alt={`Tour Image ${index + 1}`}
                        width={500}
                        height={300}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar content - Takes up 1/3 */}
        <div className="lg:sticky lg:top-20 lg:h-fit">
          <div className="rounded-2xl bg-gray-900/5 border border-gray-700 p-8">
            <div className="grid grid-cols-1 gap-4">
              <div className="border-b pb-4 border-gray-700">
                <h3 className="text-xl font-medium text-gray-400">From</h3>
                <p className="mt-4 text-4xl font-bold tracking-wider text-white">
                  ${pricing.current ?? tour.price}
                  {pricing.hasDiscount && (
                    <span className="ml-2 text-sm text-gray-400 line-through">
                      ${pricing.original}
                    </span>
                  )}
                  <span className="text-lg tracking-wide font-normal text-gray-400 ml-2">
                    / Person
                  </span>
                </p>
              </div>
              <div className="flex justify-between border-b pb-4 border-gray-700">
                <div>
                  <h3 className="text-sm lg:text-xs text-gray-400">
                    Group Size
                  </h3>
                  <p className="mt-1 font-medium text-gray-200">
                    Max {tour.maxGroupSize} people
                  </p>
                </div>
                <div>
                  <h3 className="text-sm lg:text-xs text-gray-400">
                    Difficulty
                  </h3>
                  <p className="mt-1 font-medium text-gray-200 capitalize">
                    {tour.difficulty}
                  </p>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-medium mt-2 text-gray-100">
                  Schedule a Tour
                </h3>
                <p className="mt-2 text-sm text-gray-400">
                  Reach out us to see if our schedule works for you this week to
                  start your journey experience and tour with us!
                </p>

                <BookingInquiryForm tour={tour} />
                {/* End Comment Form */}
              </div>
            </div>
          </div>
        </div>
        {/* Additional Information Section */}
        <div className="-mt-4 lg:-mt-2 lg:col-span-2">
          <div className="text-base/7 text-gray-200">
            <h2 className="text-2xl font-bold tracking-tight text-gray-300">
              Additional Information
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 mt-6 gap-4">
              {addionalInfo.map((info, index) => (
                <Information
                  key={info.name || index}
                  index={index}
                  item={{ name: info.name, description: '' }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
