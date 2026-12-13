import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

export default function HeroCarousel({ slides = [] }) {
    const [currentSlide, setCurrentSlide] = useState(0);

    useEffect(() => {
        if (!slides.length) return undefined;

        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % slides.length);
        }, 15000); // Change slide every 15 seconds

        return () => clearInterval(timer);
    }, [slides.length]);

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
