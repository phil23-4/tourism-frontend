import Image from 'next/image';

export default function AttractionGallery({ attraction }) {
  return (
    <div className="mx-auto mt-6 max-w-2xl sm:px-6 lg:grid lg:max-w-7xl lg:grid-cols-3 lg:gap-x-8 lg:px-8">
      <div className="aspect-h-2 aspect-w-3 overflow-hidden rounded-lg lg:block">
        <Image
          alt={attraction.attractionName}
          src={attraction.mainImage.url}
          layout="fill"
          objectFit="cover"
          priority
          className="h-full w-full image-hover"
        />
      </div>
      {/* Secondary and tertiary images - hidden on mobile */}
      <div className="hidden lg:grid lg:grid-cols-1 lg:gap-y-8">
        <div className="aspect-h-2 aspect-w-3 overflow-hidden rounded-lg">
          <Image
            alt={attraction.attractionName}
            src={attraction.images[0].url}
            layout="fill"
            objectFit="cover"
            className="image-hover"
          />
        </div>
        <div className="aspect-h-2 aspect-w-3 overflow-hidden rounded-lg">
          <Image
            alt={attraction.attractionName}
            src={attraction.images[1].url}
            layout="fill"
            objectFit="cover"
            className="image-hover"
          />
        </div>
      </div>

      {/* Third image - hidden on mobile */}
      <div className="hidden lg:block aspect-h-5 aspect-w-4 lg:overflow-hidden lg:rounded-lg">
        <Image
          alt={attraction.attractionName}
          src={attraction.images[2].url}
          layout="fill"
          objectFit="cover"
          className="image-hover"
        />
      </div>
    </div>
  );
}
