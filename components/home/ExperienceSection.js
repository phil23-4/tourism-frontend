import Link from 'next/link';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import ExperienceCard from '../common/ExperienceCard';

const experiences = [
  {
    name: 'Hwange Safari Game Drive',
    category: 'Safari & Wildlife',
    summary: "Get up close with Africa's Big Five in their natural habitat",
    icon: '/icons/wildlife.svg',
    images: [
      {
        type: 'video',
        url: 'https://res.cloudinary.com/deqtri7ja/video/upload/v1744445990/16680519-uhd_3840_2160_24fps_2_zdrtie.mp4',
      },
      {
        type: 'image',
        url: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457585/safari_p8zanq.jpg',
      },
      {
        type: 'image',
        url: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457729/safari-3_z6ru5j.jpg',
      },
      {
        type: 'image',
        url: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457728/safari-4_x81faq.jpg',
      },
    ],
    location: { description: 'Hwange National Park' },
    duration: '5 days',
    price: 2500,
    maxGroupSize: 8,
    rating: 4.9,
    slug: '/tours/the-mountain-climber',
  },
  {
    name: 'The Boma - Dinner & Drum Show',
    category: 'Cultural Experience',
    summary: "Immerse yourself in Zimbabwe's rich cultural heritage",
    icon: '/icons/culture.svg',
    images: [
      {
        type: 'video',
        url: 'https://res.cloudinary.com/deqtri7ja/video/upload/v1744445858/The_Boma_Dinner_Drum_Show_k7abkk.mp4',
      },
      {
        type: 'image',
        url: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744456717/culture-3_ku9k9d.jpg',
      },
      {
        type: 'image',
        url: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744456774/culture-2_h5lhm8.jpg',
      },
      {
        type: 'image',
        url: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744456717/culture-3_ku9k9d.jpg',
      },
    ],
    location: { description: 'Great Zimbabwe' },
    duration: '3 days',
    price: 1500,
    maxGroupSize: 12,
    rating: 4.8,
    slug: '/tours/the-mountain-climber',
  },
  {
    name: 'Adventure Sports',
    category: 'Advenure',
    summary:
      'Experience thrilling activities from rafting to bungee jumping',
    icon: '/icons/adventure.svg',
    images: [
      {
        type: 'video',
        url: 'https://res.cloudinary.com/deqtri7ja/video/upload/v1744448598/Let_the_adventures_begin_dont_miss_out_on_all_the_fun_zimbho_activities_ktdeou.mp4',
      },
      {
        type: 'image',
        url: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457539/adventure_sfbvsg.jpg',
      },
      {
        type: 'image',
        url: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457543/adventure-2_e7bx3w.jpg',
      },
      {
        type: 'image',
        url: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457597/adventure-3_tnzgsg.jpg',
      },
    ],
    location: { description: 'Victoria Falls' },
    duration: '4 days',
    price: 2000,
    maxGroupSize: 6,
    rating: 4.7,
    slug: '/tours/the-sea-explorer',
  },
];

export default function ExperienceSection() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center">
        <p className="text-gray-200 tracking-wide mt-12 text-lg lg:text-4xl font-bold">
          What to do
        </p>
        <Link href="/tours">
          <a className="group px-8 py-4 mt-12  text-white text-sm hover:text-yellow-300 rounded-lg font-medium transition-all duration-300 flex items-center gap-2 overflow-hidden">
            <span className="transform transition-transform duration-300 group-hover:translate-x-1">
              Explore Tours
            </span>
            <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
          </a>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 mt-6 lg:grid-cols-3 gap-8">
        {experiences.map((experience, index) => (
          <ExperienceCard
            key={experience.name}
            experience={experience}
            tag={experience.category}
            index={index}
          />
        ))}
      </div>
    </div>
  );
}
