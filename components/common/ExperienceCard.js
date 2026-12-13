import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useRef, useEffect, useCallback } from 'react';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import {
  MapPinIcon,
  ClockIcon,
  CurrencyDollarIcon,
  UserGroupIcon,
} from '@heroicons/react/24/solid';

const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

function formatPrice(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0
    ? priceFormatter.format(amount)
    : 'Price on request';
}

export default function ExperienceCard({
  experience,
  index,
  tag,
  height = 'default',
}) {
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef(null);

  const title = experience.title || experience.name || 'Tour';
  const href = experience.href
    || (experience.slug?.startsWith('/') ? experience.slug : `/tours/${experience.slug || ''}`);
  const media = experience.images || [];
  const mediaCount = media.length;
  const duration = Number(experience.duration);
  const price = experience.priceDiscount ?? experience.price;

  const goToNextSlide = useCallback(() => {
    setCurrentMediaIndex((prev) => (prev === mediaCount - 1 ? 0 : prev + 1));
  }, [mediaCount]);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) return undefined;

    video.addEventListener('ended', goToNextSlide);
    return () => video.removeEventListener('ended', goToNextSlide);
  }, [currentMediaIndex, goToNextSlide]);

  const handleMuteToggle = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsMuted((prev) => !prev);
  };

  const heightOptions = {
    small: 'h-[350px]',
    large: 'h-[400px]',
    default: 'h-[500px]',
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: index * 0.15 }}
        className={`${heightOptions[height] || heightOptions.default} group relative overflow-hidden rounded-2xl bg-neutral-800/50 backdrop-blur-sm`}
      >
        <div className="absolute inset-0">
          {tag && (
            <div className="pointer-events-none absolute left-6 top-6 z-30 rounded-lg bg-white px-3 py-1.5">
              <span className="text-xs font-medium capitalize text-black">
                {tag}
              </span>
            </div>
          )}

          {media.map((item, idx) => (
            <div
              key={idx}
              className={`absolute inset-0 transition-opacity duration-500 ${
                idx === currentMediaIndex ? 'z-10 opacity-100' : 'z-0 opacity-0'
              }`}
            >
              {item.type === 'video' ? (
                <div className="relative h-full w-full">
                  <video
                    ref={idx === currentMediaIndex ? videoRef : null}
                    key={`video-${idx}`}
                    autoPlay
                    poster={item.poster || '/images/hero.svg'}
                    preload="none"
                    muted={isMuted}
                    playsInline
                    className="h-full w-full object-cover"
                    aria-label={`Video of ${title}`}
                  >
                    <source src={item.url} type="video/mp4" />
                  </video>
                  <button
                    onClick={handleMuteToggle}
                    className="absolute right-6 top-6 z-40 rounded-full bg-black/50 p-2.5 backdrop-blur-sm transition-all hover:bg-black/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
                    aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                    type="button"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 text-white"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      {isMuted ? (
                        <path
                          fillRule="evenodd"
                          d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM12.293 7.293a1 1 0 011.414 0L15 8.586l1.293-1.293a1 1 0 111.414 1.414L16.414 10l1.293 1.293a1 1 0 01-1.414 1.414L15 11.414l-1.293 1.293a1 1 0 01-1.414-1.414L13.586 10l-1.293-1.293a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      ) : (
                        <path
                          fillRule="evenodd"
                          d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z"
                          clipRule="evenodd"
                        />
                      )}
                    </svg>
                  </button>
                </div>
              ) : (
                <Image
                  src={item.url}
                  alt={`${title} ${idx + 1}`}
                  fill
                  style={{ objectFit: 'cover' }}
                  className="transition-transform duration-700 group-hover:scale-110"
                />
              )}
            </div>
          ))}
          <div className="absolute inset-0 z-20 bg-gradient-to-b from-transparent via-black/50 to-black/90" />
        </div>

        <Link
          href={href}
          className="absolute inset-0 z-20 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-yellow-400"
          aria-label={`View ${title}`}
        />

        {mediaCount > 1 && (
          <div className="absolute left-0 right-0 top-1/2 z-40 flex -translate-y-1/2 justify-between px-4 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 max-lg:opacity-100">
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                setCurrentMediaIndex((prev) =>
                  prev === 0 ? mediaCount - 1 : prev - 1
                );
              }}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
              aria-label="Previous image"
            >
              <svg
                className="h-6 w-6 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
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
              type="button"
              onClick={(event) => {
                event.preventDefault();
                goToNextSlide();
              }}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
              aria-label="Next image"
            >
              <svg
                className="h-6 w-6 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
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

        <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-30 p-6">
          <h3 className="text-xl font-bold text-white">{title}</h3>
          <p className="mt-2 line-clamp-2 text-sm text-gray-300">
            {experience.summary}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-300">
            {experience.location?.description && (
              <span className="inline-flex items-center gap-1">
                <MapPinIcon className="h-4 w-4 text-yellow-500" aria-hidden="true" />
                {experience.location.description}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <ClockIcon className="h-4 w-4 text-yellow-500" aria-hidden="true" />
              {Number.isFinite(duration) && duration > 0
                ? `${duration} ${duration === 1 ? 'day' : 'days'}`
                : 'Duration on request'}
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-yellow-400">
              <CurrencyDollarIcon className="h-4 w-4" aria-hidden="true" />
              {formatPrice(price)}
            </span>
            {experience.maxGroupSize && (
              <span className="inline-flex items-center gap-1">
                <UserGroupIcon className="h-4 w-4 text-yellow-500" aria-hidden="true" />
                Max {experience.maxGroupSize}
              </span>
            )}
          </div>
          <span className="mt-4 inline-flex items-center font-medium text-gray-100 group-hover:text-yellow-400">
            Explore Experience
            <ArrowRightIcon className="ml-2 h-5 w-5 rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
          </span>
        </div>

        {mediaCount > 1 && (
          <div className="absolute bottom-6 left-1/2 z-40 flex -translate-x-1/2 gap-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 max-lg:opacity-100">
            {media.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  setCurrentMediaIndex(idx);
                }}
                className={`h-2 rounded-full transition-all duration-300 ${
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
