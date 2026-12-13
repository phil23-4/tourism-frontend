import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

function videoPoster(src) {
  return src
    .replace('/video/upload/', '/video/upload/so_0,w_1600,q_auto/')
    .replace(/\.mp4$/i, '.jpg');
}

function optimizedVideo(src) {
  return src.replace('/video/upload/', '/video/upload/q_auto,w_1280/');
}

export default function HeroSlider({ slides = [] }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [canPlayVideo, setCanPlayVideo] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      const saveData = Boolean(window.navigator.connection?.saveData);
      setCanPlayVideo(!query.matches && !saveData);
    };
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (!slides.length) return undefined;

    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 15000);

    return () => clearInterval(timer);
  }, [slides.length]);

  const slide = slides[currentSlide];
  if (!slide) return null;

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
                muted
                playsInline
                loop
                preload="metadata"
                poster={videoPoster(slide.src)}
                className="h-full w-full object-cover"
                aria-label="Visit Zimbabwe highlight video"
              >
                <source src={optimizedVideo(slide.src)} type="video/mp4" />
              </video>
            ) : (
              <Image
                src={videoPoster(slide.src)}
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
              priority
            />
          )}
          <div className="absolute inset-0 bg-black/50" />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-b from-gray-900/80 via-gray-900/60 to-gray-900/80" />
    </div>
  );
}
