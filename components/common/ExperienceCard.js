import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRightIcon } from '@heroicons/react/outline';
import {
  LocationMarkerIcon,
  ClockIcon,
  CurrencyDollarIcon,
  UserGroupIcon,
} from '@heroicons/react/solid';

export default function ExperienceCard({ experience, index }) {
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  return (
    <AnimatePresence mode="wait">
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
          {/* Featured Tag */}
          <div className="absolute top-6 left-6 z-30">
            <div className="flex items-center gap-2 bg-white backdrop-blur-sm px-3 py-1.5 rounded-lg">
              <span className="text-xs font-medium text-black">Featured</span>
            </div>
          </div>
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
              <h3 className="text-xl font-bold text-white">
                {experience.title}
              </h3>
            </div>

            <div className="space-y-4 text-xs">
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
                <p className="text-gray-300 text-sm">
                  {experience.description}
                </p>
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
          <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex gap-3 z-50">
            {experience.media.map((_, idx) => (
              <button
                key={idx}
                onClick={(e) => {
                  e.preventDefault();
                  setCurrentMediaIndex(idx);
                }}
                className={`h-2 rounded-full transition-all duration-300 
                  ${
                    idx === currentMediaIndex
                      ? 'w-8 bg-yellow-400'
                      : 'w-2 bg-white hover:bg-yellow-400/50'
                  }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
