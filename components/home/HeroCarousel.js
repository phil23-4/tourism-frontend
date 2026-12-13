import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

const slides = [
  {
    type: 'video',
    src: 'https://res.cloudinary.com/deqtri7ja/video/upload/v1744445990/16680519-uhd_3840_2160_24fps_2_zdrtie.mp4',
    title: "Discover Zimbabwe's Hidden Treasures",
    subtitle:
      'Plan your perfect adventure with local experts and create memories that last a lifetime.',
  },
  {
    type: 'image',
    src: 'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner%2016:9/v1744446796/victoria-falls_kyek31.jpg',
    title: 'Experience Victoria Falls',
    subtitle: 'Witness the power of one of the world&apos;s largest waterfalls',
  },
  {
    type: 'image',
    src: 'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner%2016:9/v1744446810/wildlife-safari_gta6oh.jpg',
    title: 'Explore Wildlife Safaris',
    subtitle:
      'Get up close with Africa&apos;s majestic wildlife in their natural habitat',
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

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 15000); // Change slide every 15 seconds

    return () => clearInterval(timer);
  }, []);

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
          transition={{
            duration: 0.7,
            ease: 'easeInOut',
          }}
          className="absolute inset-0"
        >
          {slides[currentSlide].type === 'video' ? (
            <video
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            >
              <source src={slides[currentSlide].src} type="video/mp4" />
            </video>
          ) : (
            <Image
              src={slides[currentSlide].src}
              alt={slides[currentSlide].title}
              fill
              style={{ objectFit: "cover" }}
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
