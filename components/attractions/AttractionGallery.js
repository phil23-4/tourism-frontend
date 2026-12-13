import Image from 'next/image';

export default function AttractionGallery({ attraction }) {
  // `images` is optional in the API (0-3 items), so never index it blindly.
  const imageUrls = [attraction?.mainImage, ...(attraction?.images || [])]
    .filter((image) => image?.url)
    .map((image) => image.url);

  if (imageUrls.length === 0) {
    return null;
  }

  const [primaryImage, ...remainingImages] = imageUrls;
  const stackedImages = remainingImages.slice(0, 2);
  const sideImage = remainingImages[2];
  const name = attraction?.attractionName || attraction?.name || 'Attraction';
  const hasExtraImages = remainingImages.length > 0;

  return (
    <div
      className={`mx-auto mt-6 max-w-2xl sm:px-6 lg:max-w-7xl lg:px-8 ${
        hasExtraImages ? 'lg:grid lg:grid-cols-4 lg:gap-x-4' : ''
      }`}
    >
      <div
        className={`relative overflow-hidden rounded-2xl ${
          hasExtraImages
            ? 'col-span-2 aspect-h-2 aspect-w-3'
            : 'h-[320px] sm:h-[420px] lg:h-[520px]'
        }`}
      >
        <Image
          alt={name}
          src={primaryImage}
          fill
          style={{ objectFit: "cover" }}
          priority
          className="h-full w-full object-cover transition-all duration-300 hover:scale-105 hover:grayscale"
        />
      </div>

      {stackedImages.length > 0 && (
        <div className="hidden lg:grid lg:grid-cols-1 lg:gap-y-4">
          {stackedImages.map((imageUrl, index) => (
            <div
              key={imageUrl}
              className="relative aspect-h-2 aspect-w-3 overflow-hidden rounded-2xl"
            >
              <Image
                alt={`${name} ${index + 2}`}
                src={imageUrl}
                fill
                style={{ objectFit: "cover" }}
                className="object-cover transition-all duration-300 hover:scale-105 hover:grayscale"
              />
            </div>
          ))}
        </div>
      )}

      {sideImage && (
        <div className="relative hidden aspect-h-5 aspect-w-4 lg:block lg:overflow-hidden lg:rounded-2xl">
          <Image
            alt={`${name} ${imageUrls.length}`}
            src={sideImage}
            fill
            style={{ objectFit: "cover" }}
            className="object-cover transition-all duration-300 hover:scale-105 hover:grayscale"
          />
        </div>
      )}
    </div>
  );
}
