import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import { ArrowRightIcon } from '@heroicons/react/outline';
import {
    LocationMarkerIcon,
    ClockIcon,
    CurrencyDollarIcon,
    UserGroupIcon,
} from '@heroicons/react/solid';

export default function Activity({ tour, index, tag, height = 'default' }) {

    const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const [isMuted, setIsMuted] = useState(true);
    const videoRef = useRef(null);

    const goToNextSlide = () => {
        setCurrentMediaIndex((prev) =>
            prev === (tour.images?.length || 0) - 1 ? 0 : prev + 1
        );
    };

    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.addEventListener('ended', goToNextSlide);
            return () => {
                if (videoRef.current) {
                    videoRef.current.removeEventListener('ended', goToNextSlide);
                }
            };
        }
    }, [currentMediaIndex]);

    const handleMuteToggle = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsMuted((prev) => !prev);
    };

    const handleMouseEnter = () => setIsHovered(true);
    const handleMouseLeave = () => setIsHovered(false);
    const handleFocus = () => setIsHovered(true);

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
                transition={{ delay: index * 0.2 }}
                className={`${heightOptions[height]} group relative  overflow-hidden rounded-2xl bg-neutral-800/50 backdrop-blur-sm`}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                onFocus={handleFocus}
                role="article"
                tabIndex={0}
            >
                <div className="absolute inset-0">
                    {/* Featured Tag */}
                    <div className="absolute top-6 left-6 z-30">
                        <div
                            className="flex items-center gap-2 bg-white backdrop-blur-sm px-3 py-1.5 rounded-lg"
                            role="banner"
                        >
                            <span className="text-xs font-medium text-black capitalize">{tag}</span>
                        </div>
                    </div>

                    {/* Media Content */}
                    {(tour.images || []).map((item, idx) => (
                        <div
                            key={idx}
                            className={`absolute inset-0 transition-opacity duration-500 ${idx === currentMediaIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
                                }`}
                            role="img"
                            aria-label={`Slide ${idx + 1} of ${tour.images?.length || 0}`}
                        >
                            {item.type === 'video' ? (
                                <div className="relative w-full h-full">
                                    <video
                                        ref={idx === currentMediaIndex ? videoRef : null}
                                        key={`video-${idx}`}
                                        autoPlay
                                        poster="https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png"
                                        preload="none"
                                        muted={isMuted}
                                        playsInline
                                        className="w-full h-full object-cover"
                                        aria-label={`Video of ${tour.name}`}
                                    >
                                        <source src={item.url} type="video/mp4" />
                                        <track kind="captions" />
                                    </video>
                                    <button
                                        role="button"
                                        onClick={handleMuteToggle}
                                        className="absolute top-6 right-6 z-80 p-2.5 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm transition-all focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:ring-offset-2"
                                        aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                                        type="button"
                                    >
                                        {isMuted ? (
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                className="h-5 w-5 text-white"
                                                viewBox="0 0 20 20"
                                                fill="currentColor"
                                                aria-hidden="true"
                                            >
                                                <path
                                                    fillRule="evenodd"
                                                    d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM12.293 7.293a1 1 0 011.414 0L15 8.586l1.293-1.293a1 1 0 111.414 1.414L16.414 10l1.293 1.293a1 1 0 01-1.414 1.414L15 11.414l-1.293 1.293a1 1 0 01-1.414-1.414L13.586 10l-1.293-1.293a1 1 0 010-1.414z"
                                                    clipRule="evenodd"
                                                />
                                            </svg>
                                        ) : (
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                className="h-5 w-5 text-white"
                                                viewBox="0 0 20 20"
                                                fill="currentColor"
                                                aria-hidden="true"
                                            >
                                                <path
                                                    fillRule="evenodd"
                                                    d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z"
                                                    clipRule="evenodd"
                                                />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                            ) : (
                                <Image
                                    src={item.url}
                                    alt={`${item.name} ${idx + 1}`}
                                    layout="fill"
                                    objectFit="cover"
                                    className="transition-transform duration-700 group-hover:scale-110"
                                    priority={idx === 0}
                                />
                            )}
                        </div>
                    ))}
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/50 to-black/90 z-20" />
                </div>



                {/* Content */}
                <div className="absolute bottom-0 left-0 right-0 p-8 z-30">
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-4">
                            <h3 className="text-xl font-bold text-white">
                                {tour.name}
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
                                        <span>{tour.location?.description || ''}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-gray-300">
                                        <ClockIcon className="w-4 h-4 text-yellow-500" />
                                        <span>{tour.duration}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-gray-300">
                                        <CurrencyDollarIcon className="w-4 h-4 text-yellow-500" />
                                        <span>${tour.priceDiscount ?? tour.price}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-gray-300">
                                        <UserGroupIcon className="w-4 h-4 text-yellow-500" />
                                        <span>Max {tour.maxGroupSize} people</span>
                                    </div>
                                </motion.div>
                            ) : (
                                <p className="text-gray-300 text-sm">
                                    {tour.summary}
                                </p>
                            )}
                        </div>
                        <Link href={`/tours/${tour.slug}`}>
                            <div className="flex  mb-8 items-center cursor-pointer text-white group-hover:text-yellow-500 font-medium">
                                <span className="mr-2">Explore</span>
                                <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                            </div>
                        </Link>
                    </div>
                </div>

                {/* Carousel Indicators */}
                {isHovered && (
                    <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex gap-3 z-50">
                        {(tour.images || []).map((_, idx) => (
                            <button
                                key={idx}
                                onClick={(e) => {
                                    e.preventDefault();
                                    setCurrentMediaIndex(idx);
                                }}
                                className={`h-2 rounded-full transition-all duration-300 
                  ${idx === currentMediaIndex
                                        ? 'w-8 bg-yellow-400'
                                        : 'w-2 bg-white hover:bg-yellow-400/50'
                                    }`}
                                aria-label={`Go to slide ${idx + 1}`}
                            />
                        ))}
                    </div>
                )}
            </motion.div>
        </AnimatePresence >
    );
}
