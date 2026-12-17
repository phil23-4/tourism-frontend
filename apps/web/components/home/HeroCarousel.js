import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

const VIDEO_SRC =
  'https://res.cloudinary.com/deqtri7ja/video/upload/q_auto,w_1280/v1744445990/16680519-uhd_3840_2160_24fps_2_zdrtie.mp4';
const VIDEO_POSTER =
  'https://res.cloudinary.com/deqtri7ja/video/upload/so_0,w_1600,q_auto/v1744445990/16680519-uhd_3840_2160_24fps_2_zdrtie.jpg';

const slides = [
  {
    type: 'video',
    src: VIDEO_SRC,
    poster: VIDEO_POSTER,
    title: "Discover Zimbabwe's Hidden Treasures",
    subtitle:
      'Plan your perfect adventure with local experts and create memories that last a lifetime.',
  },
  {
    type: 'image',
    src: 'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner%2016:9/v1744446796/victoria-falls_kyek31.jpg',
    title: 'Experience Victoria Falls',
    subtitle: "Witness the power of one of the world's largest waterfalls",
  },
  {
    type: 'image',
    src: 'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner%2016:9/v1744446810/wildlife-safari_gta6oh.jpg',
    title: 'Explore Wildlife Safaris',
    subtitle:
      "Get up close with Africa's majestic wildlife in their natural habitat",
  },
  {
    type: 'image',
    src: 'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner%2016:9/v1744446813/great-zimbabwe_uhtbrd.jpg',
    title: 'Discover Ancient History',
    subtitle: 'Journey through time at the remarkable Great Zimbabwe ruins',
  },
];

export default function HeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [canPlayVideo, setCanPlayVideo] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => {
      const saveData = Boolean(window.navigator.connection?.saveData);
      setCanPlayVideo(!query.matches && !saveData);
    };

    updatePreference();
    query.addEventListener?.('change', updatePreference);
    return () => query.removeEventListener?.('change', updatePreference);
  }, []);

  useEffect(() => {
    if (isPaused) return undefined;

    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 15000);

    return () => clearInterval(timer);
  }, [isPaused]);

  const goTo = useCallback((index) => {
    setCurrentSlide((index + slides.length) % slides.length);
  }, []);

  const slide = slides[currentSlide];
  const slideVariants = {
    enter: { y: '100%', opacity: 0 },
    center: { y: 0, opacity: 1 },
    exit: { y: '-100%', opacity: 0 },
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.7, ease: 'easeInOut' }}
          className="absolute inset-0"
        >
          {slide.type === 'video' ? (
            canPlayVideo ? (
              <video
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                poster={slide.poster}
                className="h-full w-full object-cover"
                aria-label="Visit Zimbabwe highlight video"
              >
                <source src={slide.src} type="video/mp4" />
              </video>
            ) : (
              <Image
                src={slide.poster}
                alt=""
                fill
                style={{ objectFit: 'cover' }}
                priority
              />
            )
          ) : (
            <Image
              src={slide.src}
              alt={slide.title}
              fill
              style={{ objectFit: 'cover' }}
              priority={currentSlide === 1}
            />
          )}
          <div className="absolute inset-0 bg-black/50" />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-b from-gray-900/80 via-gray-900/60 to-gray-900/80" />

      <div className="absolute bottom-6 right-6 z-50 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setIsPaused((value) => !value)}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
          aria-label={isPaused ? 'Play slideshow' : 'Pause slideshow'}
        >
          {isPaused ? (
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
              <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
            </svg>
          )}
        </button>
        <div className="flex gap-2" aria-label="Hero slides">
          {slides.map((item, index) => (
            <button
              key={item.title}
              type="button"
              aria-current={index === currentSlide ? 'true' : undefined}
              aria-label={`Show slide ${index + 1}: ${item.title}`}
              onClick={() => goTo(index)}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === currentSlide
                  ? 'w-8 bg-yellow-400'
                  : 'w-2 bg-white/60 hover:bg-white'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
