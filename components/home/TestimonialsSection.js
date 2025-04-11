import { motion } from 'framer-motion';
import Image from 'next/image';

const testimonials = [
  {
    content:
      "An incredible journey through Zimbabwe's wilderness. The guides were knowledgeable and the experience was unforgettable.",
    author: 'Sarah Johnson',
    role: 'Adventure Traveler',
    image: '/images/testimonials/sarah.jpg',
  },
  {
    content:
      "The cultural tours gave us deep insights into Zimbabwe's rich heritage. A truly authentic experience.",
    author: 'Michael Chen',
    role: 'Cultural Explorer',
    image: '/images/testimonials/michael.jpg',
  },
  {
    content:
      'From Victoria Falls to Hwange National Park, every moment was magical. Highly recommend!',
    author: 'Emma Williams',
    role: 'Nature Photographer',
    image: '/images/testimonials/emma.jpg',
  },
];

export default function TestimonialsSection() {
  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            What Our Travelers Say
          </h2>
          <p className="text-xl text-gray-600">
            Real experiences from real adventure seekers
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.author}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.2 }}
              className="bg-white rounded-2xl shadow-xl p-8"
            >
              <div className="flex items-center mb-6">
                <div className="relative w-12 h-12 rounded-full overflow-hidden mr-4">
                  <Image
                    src={testimonial.image}
                    alt={testimonial.author}
                    layout="fill"
                    objectFit="cover"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">
                    {testimonial.author}
                  </h3>
                  <p className="text-sm text-gray-600">{testimonial.role}</p>
                </div>
              </div>
              <p className="text-gray-600 italic">
                &ldquo;{testimonial.content}&rdquo;
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
