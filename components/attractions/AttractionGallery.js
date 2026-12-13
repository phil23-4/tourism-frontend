import { useState } from 'react';
import Image from 'next/image';
import ImageLightbox from '../common/ImageLightbox';

export default function AttractionGallery({ attraction }) {
  const imageUrls = [attraction?.mainImage, ...(attraction?.images || [])]
    .filter((image) => image?.url)
    .map((image) => image.url)
    .filter((url, index, all) => all.indexOf(url) === index);

  const [lightboxIndex, setLightboxIndex] = useState(null);
  const name = attraction?.attractionName || attraction?.name || 'Gallery';

  if (imageUrls.length === 0) return null;

  const [primaryImage, ...remainingImages] = imageUrls;
  const sideImages = remainingImages.slice(0, 4);

  if (imageUrls.length === 1) {
    return (
      <>
        <button
          type="button"
          onClick={() => setLightboxIndex(0)}
          className="relative block aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#efede6] focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-4"
          aria-label={`Open ${name} photos`}
        >
          <Image src={primaryImage} alt={name} fill priority sizes="100vw" className="object-cover" />
          <span className="absolute bottom-4 right-4 badge-solid">Show photo</span>
        </button>
        {lightboxIndex !== null && (
          <ImageLightbox
            images={imageUrls}
            index={lightboxIndex}
            title={name}
            onClose={() => setLightboxIndex(null)}
          />
        )}
      </>
    );
  }

  return (
    <>
      <div className="grid gap-3 lg:grid-cols-[1.55fr_1fr]">
        <button
          type="button"
          onClick={() => setLightboxIndex(0)}
          className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-[#efede6] focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-4 lg:aspect-auto lg:min-h-[480px]"
          aria-label={`Open ${name} photos`}
        >
          <Image
            src={primaryImage}
            alt={name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 62vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.02]"
          />
          {imageUrls.length > 1 && (
            <span className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[0.8125rem] font-medium text-ink shadow-sm transition hover:bg-[#f4f2ed]">
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
                <path d="m3 15 5-4 4 3 3-2 6 5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
              Show all {imageUrls.length} photos
            </span>
          )}
        </button>

        <div
          className={`grid gap-3 ${
            sideImages.length >= 4
              ? 'grid-cols-2 grid-rows-2'
              : sideImages.length === 3
                ? 'grid-cols-2 grid-rows-2'
                : 'grid-cols-1'
          }`}
        >
          {sideImages.map((imageUrl, index) => (
            <button
              key={imageUrl}
              type="button"
              onClick={() => setLightboxIndex(index + 1)}
              className={`group relative hidden overflow-hidden rounded-2xl bg-[#efede6] focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-4 lg:block ${
                sideImages.length === 3 && index === 2 ? 'col-span-2' : ''
              }`}
              aria-label={`Open ${name} photo ${index + 2}`}
            >
              <Image
                src={imageUrl}
                alt={`${name} ${index + 2}`}
                fill
                sizes="38vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
            </button>
          ))}
        </div>
      </div>

      {/* Mobile swipe strip */}
      {imageUrls.length > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1 lg:hidden hide-scrollbar">
          {imageUrls.slice(1).map((imageUrl, index) => (
            <button
              key={imageUrl}
              type="button"
              onClick={() => setLightboxIndex(index + 1)}
              className="relative h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-[#efede6]"
              aria-label={`Open ${name} photo ${index + 2}`}
            >
              <Image src={imageUrl} alt="" fill sizes="128px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {lightboxIndex !== null && (
        <ImageLightbox
          images={imageUrls}
          index={lightboxIndex}
          title={name}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </>
  );
}
