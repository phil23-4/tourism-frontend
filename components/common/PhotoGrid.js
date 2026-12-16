import { useState } from 'react';
import Image from 'next/image';
import ImageLightbox from './ImageLightbox';
import { collectImageUrls } from '../../lib/images';

export default function PhotoGrid({ images = [], title = 'Photo gallery' }) {
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const urls = collectImageUrls(images);

  if (!urls.length) return null;

  return (
    <>
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {urls.map((url, index) => (
          <button
            key={url}
            type="button"
            onClick={() => setLightboxIndex(index)}
            className="group relative overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
            aria-label={`Open ${title} image ${index + 1}`}
          >
            <Image
              className="h-48 w-full rounded-xl bg-[#efede6] object-cover transition-all duration-500 group-hover:scale-[1.03]"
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
