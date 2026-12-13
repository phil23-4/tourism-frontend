import { useState } from 'react';
import Image from 'next/image';
import ImageLightbox from '../common/ImageLightbox';

export default function AttractionGallery({ attraction }) {
  // `images` is optional in the API (0-3 items), so never index it blindly.
  const imageUrls = [attraction?.mainImage, ...(attraction?.images || [])]
    .filter((image) => image?.url)
    .map((image) => image.url);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  if (imageUrls.length === 0) {
    return null;
  }

  const [primaryImage, ...remainingImages] = imageUrls;
  const stackedImages = remainingImages.slice(0, 2);
  const sideImage = remainingImages[2];
  const name = attraction?.attractionName || attraction?.name || 'Attraction';
  const hasExtraImages = remainingImages.length > 0;

  return (
    <>
      <div
        className={`mx-auto mt-6 max-w-2xl sm:px-6 lg:max-w-7xl lg:px-8 ${
          hasExtraImages ? 'lg:grid lg:grid-cols-4 lg:gap-x-4' : ''
        }`}
      >
        <div
          className={`relative overflow-hidden rounded-2xl ${
            hasExtraImages
              ? 'col-span-2 aspect-[3/2]'
              : 'h-[320px] sm:h-[420px] lg:h-[520px]'
          }`}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            className="group relative block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
            aria-label={`Open ${name} image 1`}
          >
            <Image
              alt={name}
              src={primaryImage}
              fill
              style={{ objectFit: 'cover' }}
              priority
              className="h-full w-full object-cover transition-all duration-300 group-hover:scale-105 group-hover:grayscale"
            />
          </button>
        </div>

        {stackedImages.length > 0 && (
          <div className="hidden lg:grid lg:grid-cols-1 lg:gap-y-4">
            {stackedImages.map((imageUrl, index) => (
              <div
                key={imageUrl}
                className="relative aspect-[3/2] overflow-hidden rounded-2xl"
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(index + 1)}
                  className="group relative block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
                  aria-label={`Open ${name} image ${index + 2}`}
                >
                  <Image
                    alt={`${name} ${index + 2}`}
                    src={imageUrl}
                    fill
                    style={{ objectFit: 'cover' }}
                    className="object-cover transition-all duration-300 group-hover:scale-105 group-hover:grayscale"
                  />
                </button>
              </div>
            ))}
          </div>
        )}

        {sideImage && (
          <div className="relative hidden aspect-[4/5] lg:block lg:overflow-hidden lg:rounded-2xl">
            <button
              type="button"
              onClick={() => setLightboxIndex(3)}
              className="group relative block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
              aria-label={`Open ${name} image 4`}
            >
              <Image
                alt={`${name} ${imageUrls.length}`}
                src={sideImage}
                fill
                style={{ objectFit: 'cover' }}
                className="object-cover transition-all duration-300 group-hover:scale-105 group-hover:grayscale"
              />
            </button>
          </div>
        )}
      </div>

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
