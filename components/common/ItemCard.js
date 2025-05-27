'use client';
import React, { useState, useRef } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/outline';

export default function ItemCard({ item, onSelect }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const videoRef = useRef(null);

  // Combine video and images into slides array
  const slides = [
    {
      type: 'video',
      url: item.videoUrl,
      poster: item.videoPoster || item.images?.[0],
    },
    ...item.images.slice(0, 3).map((img) => ({ type: 'image', url: img })),
  ];

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (videoRef.current && currentSlide === 0) {
      videoRef.current.play().catch(() => {
        // Handle play promise rejection
      });
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const handleTouchStart = () => {
    setIsHovered(true);
    if (videoRef.current && currentSlide === 0) {
      videoRef.current.play().catch(() => {
        // Handle play promise rejection
      });
    }
  };

  return (
    <div
      className="group relative overflow-hidden cursor-pointer"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onClick={onSelect}
    >
      {/* Slideshow Container */}
      <div className="relative aspect-square sm:aspect-[16/19] overflow-hidden">
        {/* Slides */}
        <div className="relative w-full h-full">
          {slides.map((slide, index) => (
            <div
              key={index}
              className={`absolute inset-0 transition-opacity duration-300
                                ${
                                  currentSlide === index
                                    ? 'opacity-100'
                                    : 'opacity-0'
                                }`}
            >
              {slide.type === 'video' ? (
                <video
                  ref={videoRef}
                  className="w-full h-full object-cover rounded-lg"
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  poster={slide.poster}
                >
                  <source src={slide.url} type="video/mp4" />
                </video>
              ) : (
                <img
                  src={slide.url}
                  alt={`Property view ${index}`}
                  className="w-full h-full object-cover rounded-lg"
                  loading="lazy"
                />
              )}
            </div>
          ))}
        </div>

        {/* Navigation Arrows - Hidden on small screens, shown on hover for larger screens */}
        {slides.length > 1 && (
          <div className="absolute inset-0 flex items-center justify-between p-2 sm:p-4 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <button
              onClick={(e) => {
                e.stopPropagation();
                prevSlide();
              }}
              className="p-2 sm:p-3 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors pointer-events-auto touch-manipulation"
              aria-label="Previous image"
            >
              <ChevronLeftIcon className="w-4 h-4 lg:w-3 sm:h-3" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                nextSlide();
              }}
              className="p-2 sm:p-3 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors pointer-events-auto touch-manipulation"
              aria-label="Next image"
            >
              <ChevronRightIcon className="w-4 h-4 lg:w-3 sm:h-3" />
            </button>
          </div>
        )}

        {/* Slide Indicators */}
        {slides.length > 1 && (
          <div className="absolute bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 flex gap-1 sm:gap-2">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentSlide(index);
                }}
                className={`h-1.5 sm:h-2 rounded-full transition-all duration-300 touch-manipulation
                                  ${
                                    currentSlide === index
                                      ? 'w-6 sm:w-8 bg-yellow-400'
                                      : 'w-1.5 sm:w-2 bg-white/70 hover:bg-yellow-400/50'
                                  }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        )}

        {/* Mobile swipe hint */}
        {slides.length > 1 && (
          <div className="sm:hidden absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
            {currentSlide + 1}/{slides.length}
          </div>
        )}
      </div>

      {/* Item Details */}
      <div className="py-3 sm:py-4 space-y-2 sm:space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-xs sm:text-sm text-gray-400 truncate">
              {item.location}
            </p>
            <h3 className="text-sm sm:text-lg font-medium text-white line-clamp-2 leading-tight">
              {item.title}
            </h3>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-sm sm:text-lg font-semibold text-white">
              {item.price}
            </p>
            <p className="text-xs sm:text-sm text-gray-400">per night</p>
          </div>
        </div>

        {/* Amenities */}
        <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-gray-400">
          <div className="flex items-center gap-1">
            <span>{item.beds}</span>
            <span className="hidden xs:inline">beds</span>
            <span className="xs:hidden">bd</span>
          </div>
          <div className="flex items-center gap-1">
            <span>{item.baths}</span>
            <span className="hidden xs:inline">baths</span>
            <span className="xs:hidden">ba</span>
          </div>
          <div className="flex items-center gap-1">
            <span>{item.guests}</span>
            <span className="hidden xs:inline">guests</span>
            <span className="xs:hidden">gu</span>
          </div>
        </div>
      </div>
    </div>
  );
}
