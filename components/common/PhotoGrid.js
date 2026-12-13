import { useState } from 'react';
import Image from 'next/image';
import ImageLightbox from './ImageLightbox';

export default function PhotoGrid({ images = [], title = 'Photo gallery' }) {
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const urls = images.map((image) => image.url).filter(Boolean);

  if (!urls.length) return null;

  return (
    <>
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {urls.map((url, index) => (
          <button
            key={url}
            type="button"
            onClick={() => setLightboxIndex(index)}
            className="group relative overflow-hidden rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
            aria-label={`Open ${title} image ${index + 1}`}
          >
            <Image
              className="h-40 w-full rounded-lg bg-neutral-800 object-cover transition-all duration-300 group-hover:scale-105"
              src={url}
              alt={`${title} ${index + 1}`}
              width={500}
              height={300}
            />
          </button>
        ))}
      </div>

      {lightboxIndex !== null && (
        <ImageLightbox
          images={urls}
          index={lightboxIndex}
          title={title}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </>
  );
}
