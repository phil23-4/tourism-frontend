'use client';
import React, { useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/outline';

export default function ItemCard({ item, onSelect }) {
  const [currentSlide, setCurrentSlide] = useState(0);

  // Combine video and images into slides array
  const slides = [
    { type: 'video', url: item.videoUrl },
    ...item.images.slice(0, 3).map((img) => ({ type: 'image', url: img })),
  ];

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  return (
    <div className="group relative overflow-hidden ">
      {/* Slideshow Container */}
      <div className="relative aspect-[16/16] overflow-hidden">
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
                  className="w-full h-full object-cover rounded-lg"
                  autoPlay
                  loop
                  muted
                  playsInline
                >
                  <source src={slide.url} type="video/mp4" />
                </video>
              ) : (
                <img
                  src={slide.url}
                  alt={`Slide ${index + 1}`}
                  className="w-full h-full object-cover rounded-lg"
                />
              )}
            </div>
          ))}
        </div>

        {/* Navigation Arrows */}
        <div className="absolute inset-0 flex items-center justify-between p-4 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={prevSlide}
            className="p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
          >
            <ChevronLeftIcon className="w-5 h-5" />
          </button>
          <button
            onClick={nextSlide}
            className="p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
          >
            <ChevronRightIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Slide Indicators */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`h-2 rounded-full transition-all duration-300 
                                ${
                                  currentSlide === index
                                    ? 'w-8 bg-yellow-400'
                                    : 'w-2 bg-white hover:bg-yellow-400/50'
                                }`}
            />
          ))}
        </div>
      </div>

      {/* Item Details */}
      <div className="py-4 space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-400">{item.location}</p>
            <h3 className="text-lg font-medium text-white">{item.title}</h3>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold text-white">{item.price}</p>
            <p className="text-sm text-gray-400">per night</p>
          </div>
        </div>

        {/* Amenities */}
        <div className="flex items-center gap-4 text-sm text-gray-400">
          <div className="flex items-center gap-1">
            <span>{item.beds}</span>
            <span>beds</span>
          </div>
          <div className="flex items-center gap-1">
            <span>{item.baths}</span>
            <span>baths</span>
          </div>
          <div className="flex items-center gap-1">
            <span>{item.guests}</span>
            <span>guests</span>
          </div>
        </div>
      </div>
    </div>
  );
}
