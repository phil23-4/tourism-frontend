/* eslint-disable @next/next/no-img-element -- gallery URLs come from the API */
import { Fragment, useEffect, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';

export default function ImageLightbox({ images = [], index = 0, onClose, title = 'Photo gallery' }) {
  const [current, setCurrent] = useState(index);

  useEffect(() => setCurrent(index), [index]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'ArrowLeft') {
        setCurrent((value) => (value === 0 ? images.length - 1 : value - 1));
      } else if (event.key === 'ArrowRight') {
        setCurrent((value) => (value === images.length - 1 ? 0 : value + 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [images.length]);

  if (!images.length) return null;

  const src = images[current];

  return (
    <Transition.Root show as={Fragment}>
      <Dialog as="div" className="relative z-[250]" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/90" aria-hidden="true" />
        </Transition.Child>

        <div className="fixed inset-0 flex flex-col">
          <div className="flex items-center justify-between px-4 py-4 text-white">
            <p className="text-sm text-gray-300">
              {current + 1} / {images.length}
            </p>
            <button
              type="button"
              autoFocus
              onClick={onClose}
              className="rounded-full bg-white/10 p-2 hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
            >
              <span className="sr-only">Close gallery</span>
              <XMarkIcon className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-4 pb-6">
            <button
              type="button"
              onClick={() => setCurrent((value) => (value === 0 ? images.length - 1 : value - 1))}
              className="absolute left-2 z-10 rounded-full bg-black/50 p-3 text-white hover:bg-black/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 sm:left-6"
              aria-label="Previous image"
            >
              <ChevronLeftIcon className="h-6 w-6" aria-hidden="true" />
            </button>

            <img
              src={src}
              alt={`${title} — image ${current + 1}`}
              className="max-h-full max-w-full rounded-lg object-contain"
            />

            <button
              type="button"
              onClick={() => setCurrent((value) => (value === images.length - 1 ? 0 : value + 1))}
              className="absolute right-2 z-10 rounded-full bg-black/50 p-3 text-white hover:bg-black/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 sm:right-6"
              aria-label="Next image"
            >
              <ChevronRightIcon className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  );
}
