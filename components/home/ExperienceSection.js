import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRightIcon, CalendarIcon, XIcon } from '@heroicons/react/outline';
import {
  LocationMarkerIcon,
  ClockIcon,
  CurrencyDollarIcon,
  UserGroupIcon,
  StarIcon,
} from '@heroicons/react/solid';

const experiences = [
  {
    title: 'Wildlife Safaris',
    description: "Get up close with Africa's Big Five in their natural habitat",
    icon: '/icons/wildlife.svg',
    media: [
      {
        type: 'video',
        src: 'https://res.cloudinary.com/deqtri7ja/video/upload/v1744445990/16680519-uhd_3840_2160_24fps_2_zdrtie.mp4',
      },
      { type: 'image', src: '/images/safari.jpg' },
      { type: 'image', src: '/images/safari-2.jpg' },
      { type: 'image', src: '/images/safari-3.jpg' },
    ],
    location: 'Hwange National Park',
    duration: '5 days',
    price: 2500,
    maxGroupSize: 8,
    rating: 4.9,
    href: '/tours?type=wildlife',
  },
  {
    title: 'Cultural Experience',
    description: "Immerse yourself in Zimbabwe's rich cultural heritage",
    icon: '/icons/culture.svg',
    media: [
      {
        type: 'video',
        src: 'https://res.cloudinary.com/deqtri7ja/video/upload/v1744445858/The_Boma_Dinner_Drum_Show_k7abkk.mp4',
      },
      { type: 'image', src: '/images/culture.jpg' },
      { type: 'image', src: '/images/culture-2.jpg' },
      { type: 'image', src: '/images/culture-3.jpg' },
    ],
    location: 'Great Zimbabwe',
    duration: '3 days',
    price: 1500,
    maxGroupSize: 12,
    rating: 4.8,
    href: '/tours?type=cultural',
  },
  {
    title: 'Adventure Sports',
    description:
      'Experience thrilling activities from rafting to bungee jumping',
    icon: '/icons/adventure.svg',
    media: [
      { type: 'video', src: '/videos/adventure-sports.mp4' },
      { type: 'image', src: '/images/adventure.jpg' },
      { type: 'image', src: '/images/adventure-2.jpg' },
      { type: 'image', src: '/images/adventure-3.jpg' },
    ],
    location: 'Victoria Falls',
    duration: '4 days',
    price: 2000,
    maxGroupSize: 6,
    rating: 4.7,
    href: '/tours?type=adventure',
  },
];

function ExperienceCard({ experience, index }) {
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.2 }}
      className="group relative h-[500px] overflow-hidden rounded-2xl bg-neutral-800/50 backdrop-blur-sm"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Media Carousel */}
      <div className="absolute inset-0">
        {experience.media.map((item, idx) => (
          <div
            key={idx}
            className={`absolute inset-0 transition-opacity duration-500 ${
              idx === currentMediaIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
          >
            {item.type === 'video' ? (
              <video
                autoPlay
                muted
                loop
                playsInline
                className="w-full h-full object-cover"
              >
                <source src={item.src} type="video/mp4" />
              </video>
            ) : (
              <Image
                src={item.src}
                alt={`${experience.title} ${idx + 1}`}
                layout="fill"
                objectFit="cover"
                className="transition-transform duration-700 group-hover:scale-110"
              />
            )}
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/50 to-black/90 z-20" />
      </div>

      {/* Carousel Controls */}
      {isHovered && (
        <div className="absolute top-1/2 left-0 right-0 flex justify-between px-4 z-40 -translate-y-1/2">
          <button
            onClick={(e) => {
              e.preventDefault();
              setCurrentMediaIndex((prev) =>
                prev === 0 ? experience.media.length - 1 : prev - 1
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
              setCurrentMediaIndex((prev) =>
                prev === experience.media.length - 1 ? 0 : prev + 1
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
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <h3 className="text-xl font-bold text-white">{experience.title}</h3>
          </div>

          <div className="space-y-4 text-sm">
            {isHovered ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="grid grid-cols-2 gap-4"
              >
                <div className="flex items-center gap-2 text-gray-300">
                  <LocationMarkerIcon className="w-4 h-4 text-yellow-500" />
                  <span>{experience.location}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <ClockIcon className="w-4 h-4 text-yellow-500" />
                  <span>{experience.duration}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <CurrencyDollarIcon className="w-4 h-4 text-yellow-500" />
                  <span>${experience.price}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <UserGroupIcon className="w-4 h-4 text-yellow-500" />
                  <span>Max {experience.maxGroupSize} people</span>
                </div>
              </motion.div>
            ) : (
              <p className="text-gray-300 text-sm">{experience.description}</p>
            )}
          </div>
          <Link href={experience.href}>
            <div className="flex items-center cursor-pointer text-yellow-500 mb-4 font-medium">
              <span className="mr-2">Explore Experience</span>
              <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
            </div>
          </Link>
        </div>
      </div>

      {/* Carousel Indicators */}
      {isHovered && (
        <div className="absolute bottom-4 mt-2 left-1/2 transform -translate-x-1/2 flex gap-2 z-30">
          {experience.media.map((_, idx) => (
            <button
              key={idx}
              onClick={(e) => {
                e.preventDefault();
                setCurrentMediaIndex(idx);
              }}
              className={`w-3 h-3 rounded-full transition-all ${
                idx === currentMediaIndex
                  ? 'w-6 bg-yellow-500'
                  : 'bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      )}
    </motion.div>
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
