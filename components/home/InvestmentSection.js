import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect } from 'react';

const investmentInfoSlides = [
  {
    id: 1,
    title: 'General Investment (GI) License',
    subtitle: 'Private Business',
    description:
      'This is where you wish to start a private business in Zimbabwe. You can own 100% of your business to get your investment off the ground. The license is issued by the Zimbabwe Investment Development Agency (ZIDA).',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
    href: 'https://zidainvest.com/general-investment-license/',
  },
  {
    id: 2,
    title: 'Public Private Partnerships',
    subtitle: 'Investment Opportunities',
    description:
      'This is where you wish to partner with the Government, a local authority, or a state-owned enterprise to run a business. You can own 100% of your business to get your investment off the ground. The license is issued by the Zimbabwe Investment Development Agency (ZIDA).',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
    href: 'https://zidainvest.com/public-private-partnerships/',
  },
  {
    id: 3,
    title: 'Special Economic Zones',
    subtitle: 'Incentives',
    description:
      'ZIDA designates and regulates Special Economic Zones (SEZs). You can apply to develop an SEZ, operate an SEZ, or run a business in an SEZ. The SEZ license is issued by the Zimbabwe Investment Development Agency (ZIDA).',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
    href: 'https://zidainvest.com/special-economic-zone/',
  },
];

const investmentInfo = [
  {
    id: 1,
    title: 'Why Invest in Zimbabwe?',
    subtitle: 'Five Reasons to Invest',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
    href: 'https://zidainvest.com/why-zimbabwe/',
  },
  {
    id: 2,
    title: 'Starting a Business',
    subtitle: 'How to Invest',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
    href: 'https://zidainvest.com/establishing-a-business/',
  },
  {
    id: 3,
    title: 'Explore Key Sectors',
    subtitle: 'Investment Opportunities',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
    href: 'https://zidainvest.com/key-sectors/',
  },

  {
    id: 4,
    title: 'Advice & information',
    subtitle: 'Investors Services',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
    href: 'https://zidainvest.com/investor-services/',
  },
];

export default function Investment() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [direction, setDirection] = useState(0);

  // Auto advance slides
  useEffect(() => {
    const timer = setInterval(() => {
      setDirection(1);
      setCurrentSlide((prev) => (prev + 1) % investmentInfoSlides.length);
    }, 10000);

    return () => clearInterval(timer);
  }, []);

  const slideVariants = {
    enter: (direction) => ({
      x: direction > 0 ? 1000 : -1000,
      opacity: 0,
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
    },
    exit: (direction) => ({
      zIndex: 0,
      x: direction < 0 ? 1000 : -1000,
      opacity: 0,
    }),
  };

  const swipeConfidenceThreshold = 10000;
  const swipePower = (offset, velocity) => {
    return Math.abs(offset) * velocity;
  };

  const paginate = (newDirection) => {
    setDirection(newDirection);
    setCurrentSlide(
      (prev) =>
        (prev + newDirection + investmentInfoSlides.length) %
        investmentInfoSlides.length
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 lg:mt-28">
      <div className="flex justify-between items-center mb-8">
        <p className="text-gray-200 tracking-wide text-lg lg:text-4xl font-bold">
          Investment Information
        </p>
      </div>
      <div className="relative h-[500px] overflow-hidden rounded-2xl">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={currentSlide}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: 'spring', stiffness: 300, damping: 30 },
              opacity: { duration: 0.2 },
            }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={1}
            onDragEnd={(e, { offset, velocity }) => {
              const swipe = swipePower(offset.x, velocity.x);
              if (swipe < -swipeConfidenceThreshold) {
                paginate(1);
              } else if (swipe > swipeConfidenceThreshold) {
                paginate(-1);
              }
            }}
            className="absolute group inset-0"
          >
            <div className="h-full w-full grid grid-cols-1 md:grid-cols-3 lg:grid-cols-12 bg-gray-900/90">
              <div className="p-8 md:p-12 flex flex-col col-span-5 justify-center text-center lg:text-left relative">
                <span className="text-yellow-400 text-[15px] font-bold tracking-wider">
                  {investmentInfoSlides[currentSlide].subtitle}
                </span>
                <h3 className="text-white text-xl lg:text-2xl font-bold mt-2">
                  {investmentInfoSlides[currentSlide].title}
                </h3>
                <p className="text-gray-200 mt-4">
                  {investmentInfoSlides[currentSlide].description}
                </p>
                <Link href={investmentInfoSlides[currentSlide].href} passHref>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center mt-6 text-yellow-400 hover:text-yellow-300 transition-colors mx-auto lg:mx-0"
                  >
                    <span className="mr-2">Learn More</span>
                    <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                  </a>
                </Link>

                {/* Centered Indicators */}
                <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
                  {investmentInfoSlides.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentSlide(index)}
                      className={`h-2 rounded-full transition-all duration-300 
                        ${
                          index === currentSlide
                            ? 'w-8 bg-yellow-400'
                            : 'w-2 bg-white hover:bg-yellow-400/50'
                        }`}
                      aria-label={`Go to slide ${index + 1}`}
                    />
                  ))}
                </div>
              </div>
              <div className="relative hidden md:block col-span-7">
                <Image
                  src={investmentInfoSlides[currentSlide].image}
                  alt={investmentInfoSlides[currentSlide].title}
                  fill
                  style={{ objectFit: "cover" }}
                />

                <div className="absolute inset-0 bg-black/50" />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
        {investmentInfo.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.2 }}
            className="group relative overflow-hidden rounded-lg"
          >
            <div className="aspect-w-3 aspect-h-3">
              <Image
                src={item.image}
                alt={item.title}
                fill
                style={{ objectFit: "cover" }}
                className="transition-transform duration-300 group-hover:scale-110"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 group-hover:bg-dark/90 transition">
              <span className="text-gray-100 text-sm font-bold">
                {item.subtitle}
              </span>
              <h3 className="text-gray-200 text-lg py-2">{item.title}</h3>
              <Link href={item.href} passHref>
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex gap-2 items-center text-xs group-hover:text-sm text-white group-hover:text-yellow-300 font-medium"
                >
                  More Info
                  <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                </a>
              </Link>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
