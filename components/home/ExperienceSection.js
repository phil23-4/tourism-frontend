import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRightIcon, CalendarIcon, XIcon } from '@heroicons/react/outline';

const experiences = [
  {
    title: 'Wildlife Safaris',
    description: "Get up close with Africa's Big Five in their natural habitat",
    icon: '/icons/wildlife.svg',
    images: [
      '/images/safari.jpg',
      '/images/safari-2.jpg',
      '/images/safari-3.jpg',
    ],
    features: [
      'Game drives',
      'Bird watching',
      'Night safaris',
      'Photography sessions',
    ],
    href: '/tours?type=wildlife',
  },
  {
    title: 'Cultural Experience',
    description: "Immerse yourself in Zimbabwe's rich cultural heritage",
    icon: '/icons/culture.svg',
    images: [
      '/images/culture.jpg',
      '/images/culture-2.jpg',
      '/images/culture-3.jpg',
    ],
    features: [
      'Village visits',
      'Traditional ceremonies',
      'Craft workshops',
      'Local cuisine',
    ],
    href: '/tours?type=cultural',
  },
  {
    title: 'Adventure Sports',
    description:
      'Experience thrilling activities from rafting to bungee jumping',
    icon: '/icons/adventure.svg',
    images: [
      '/images/adventure.jpg',
      '/images/adventure-2.jpg',
      '/images/adventure-3.jpg',
    ],
    features: [
      'White water rafting',
      'Bungee jumping',
      'Zip lining',
      'Rock climbing',
    ],
    href: '/tours?type=adventure',
  },
];

function ExperienceCard({ experience, index }) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  return (
    <Link href={experience.href}>
      <>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.2 }}
          className="group relative h-[500px] overflow-hidden rounded-2xl bg-neutral-800/50 backdrop-blur-sm"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Image Carousel */}
          <div className="absolute inset-0">
            {experience.images.map((image, idx) => (
              <div
                key={idx}
                className={`absolute inset-0 transition-opacity duration-500 ${
                  idx === currentImageIndex
                    ? 'opacity-100 z-10'
                    : 'opacity-0 z-0'
                }`}
              >
                <Image
                  src={image}
                  alt={`${experience.title} ${idx + 1}`}
                  layout="fill"
                  objectFit="cover"
                  className="transition-transform duration-700 group-hover:scale-110"
                />
              </div>
            ))}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/50 to-black/90 z-20" />
          </div>

          {/* Carousel Controls - Only visible on hover */}
          {isHovered && (
            <div className="absolute top-1/2 left-0 right-0 flex justify-between px-4 z-30">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  setCurrentImageIndex((prev) =>
                    prev === 0 ? experience.images.length - 1 : prev - 1
                  );
                }}
                className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center backdrop-blur-sm transition-all"
              >
                <svg
                  className="w-6 h-6 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  setCurrentImageIndex((prev) =>
                    prev === experience.images.length - 1 ? 0 : prev + 1
                  );
                }}
                className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center backdrop-blur-sm transition-all"
              >
                <svg
                  className="w-6 h-6 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </div>
          )}

          {/* Content */}
          <div className="absolute bottom-0 left-0 right-0 p-8 z-30">
            <div className="flex flex-col gap-4 mb-4">
              <h3 className="text-xl font-bold text-white">
                {experience.title}
              </h3>
              {/* Dynamic Footer Content */}
              <div className="overflow-hidden">
                {isHovered ? (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="grid grid-cols-2 gap-2"
                  >
                    {experience.features.map((feature, idx) => (
                      <div
                        key={idx}
                        className="flex items-center text-sm gap-2 text-gray-300"
                      >
                        <svg
                          className="w-4 h-4 text-yellow-500"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        {feature}
                      </div>
                    ))}
                  </motion.div>
                ) : (
                  <p className="text-gray-300 text-sm mb-4">
                    {experience.description}
                  </p>
                )}
              </div>
            </div>

            {/* Explore Link - Only visible on hover */}
            {/* {isHovered && ( */}
            <div className="flex items-center text-yellow-500 font-medium mt-4">
              <span className="mr-2">Explore</span>
              <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
            </div>
            {/* )} */}
          </div>

          {/* Carousel Indicators only visible on hover*/}
          {isHovered && (
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2 z-30">
              {experience.images.map((_, idx) => (
                <button
                  key={idx}
                  onClick={(e) => {
                    e.preventDefault();
                    setCurrentImageIndex(idx);
                  }}
                  className={`w-2 h-2 rounded-full transition-all ${
                    idx === currentImageIndex
                      ? 'w-6 bg-yellow-500'
                      : 'bg-white/50 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
          )}
        </motion.div>
      </>
    </Link>
  );
}

export default function ExperienceSection() {
  return (
    <section className="py-20 bg-neutral-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="text-yellow-500 font-medium mb-4 block">
              CHOOSE YOUR EXPERIENCE
            </span>
            <h2 className="text-4xl font-bold text-white mb-4">
              Popular Experiences
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              Choose from a variety of carefully curated experiences that
              showcase the best of Zimbabwe
            </p>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {experiences.map((experience, index) => (
            <ExperienceCard
              key={experience.title}
              experience={experience}
              index={index}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
