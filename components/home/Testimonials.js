import Image from 'next/image';
import { StarIcon } from '@heroicons/react/solid';

const testimonials = [
  {
    id: 1,
    content:
      'An incredible experience! The Victoria Falls tour was breathtaking, and our guide was extremely knowledgeable.',
    author: {
      name: 'Sarah Johnson',
      role: 'Adventure Traveler',
      image: '/images/profile.jpg',
    },
    rating: 5,
  },
  {
    id: 2,
    content:
      'The safari exceeded all our expectations. Seeing the elephants up close in Hwange was a dream come true.',
    author: {
      name: 'Michael Chen',
      role: 'Wildlife Photographer',
      image: '/images/profile.jpg',
    },
    rating: 5,
  },
  {
    id: 3,
    content:
      'Professional service from start to finish. The team made our family trip to Zimbabwe unforgettable.',
    author: {
      name: 'David Smith',
      role: 'Family Traveler',
      image: '/images/profile.jpg',
    },
    rating: 5,
  },
];

export default function Testimonials() {
  return (
    <section className="py-24 bg-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-200 sm:text-4xl">
            What Our Travelers Say
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-400">
            Real experiences from our satisfied guests
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((testimonial) => (
            <div
              key={testimonial.id}
              className="bg-gray-900 rounded-lg p-8 transform hover:-translate-y-1 transition-transform duration-300"
            >
              <div className="flex items-center mb-6">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <StarIcon key={i} className="h-5 w-5 text-yellow-500" />
                ))}
              </div>

              <blockquote>
                <p className="text-gray-300 text-lg leading-relaxed">
                  &ldquo;{testimonial.content}&rdquo;
                </p>
              </blockquote>

              <div className="mt-6 flex items-center">
                <div className="flex-shrink-0">
                  <div className="relative h-12 w-12 rounded-full overflow-hidden">
                    <Image
                      src={testimonial.author.image}
                      alt={testimonial.author.name}
                      layout="fill"
                      objectFit="cover"
                    />
                  </div>
                </div>
                <div className="ml-4">
                  <div className="text-base font-medium text-gray-200">
                    {testimonial.author.name}
                  </div>
                  <div className="text-sm text-gray-400">
                    {testimonial.author.role}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
