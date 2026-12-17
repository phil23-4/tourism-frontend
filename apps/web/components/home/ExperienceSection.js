import Link from 'next/link';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import ExperienceCard from '../common/ExperienceCard';

function toMedia(tour) {
  return [tour.mainImage, ...(tour.images || [])]
    .filter((image) => image?.url)
    .map((image) => ({
      type: image.type === 'video' ? 'video' : 'image',
      url: image.url,
    }));
}

export default function ExperienceSection({ tours = [] }) {
  const experiences = tours.slice(0, 3).map((tour) => ({
    ...tour,
    images: toMedia(tour),
  }));

  if (experiences.length === 0) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center">
        <h2 className="text-gray-200 tracking-wide mt-12 text-lg lg:text-4xl font-bold">
          What to do
        </h2>
        <Link
          href="/tours"
          className="group px-8 py-4 mt-12 text-white text-sm hover:text-yellow-300 rounded-lg font-medium transition-all duration-300 flex items-center gap-2 overflow-hidden"
        >
          <span className="transform transition-transform duration-300 group-hover:translate-x-1">
            Explore Tours
          </span>
          <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 mt-6 lg:grid-cols-3 gap-8">
        {experiences.map((experience, index) => (
          <ExperienceCard
            key={experience.id || experience.slug}
            experience={experience}
            tag={experience.category}
            index={index}
          />
        ))}
      </div>
    </div>
  );
}
