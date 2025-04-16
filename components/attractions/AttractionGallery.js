import Image from 'next/image';

export default function AttractionGallery({ attraction }) {
  return (
    <div className="mx-auto mt-6 max-w-2xl h-[600px] sm:px-6 lg:grid lg:max-w-7xl lg:grid-cols-4 lg:gap-x-4 lg:px-8 cursor-pointer">
      <div className="col-span-2 aspect-h-2 aspect-w-3 overflow-hidden rounded-2xl lg:block">
        <Image
          alt={attraction.attractionName}
          src={attraction.mainImage.url}
          layout="fill"
          objectFit="cover"
          priority
          className="h-full w-full object-cover transition-all duration-300 hover:scale-105 hover:grayscale"
        />
      </div>
      {/* Secondary and tertiary images - hidden on mobile */}
      <div className="hidden lg:grid lg:grid-cols-1 lg:gap-y-4">
        <div className="aspect-h-2 aspect-w-3 overflow-hidden rounded-2xl">
          <Image
            alt={attraction.attractionName}
            src={attraction.images[0].url}
            layout="fill"
            objectFit="cover"
            className="object-cover transition-all duration-300 hover:scale-105 hover:grayscale"
          />
        </div>
        <div className="aspect-h-2 aspect-w-3 overflow-hidden rounded-2xl">
          <Image
            alt={attraction.attractionName}
            src={attraction.images[1].url}
            layout="fill"
            objectFit="cover"
            className="object-cover transition-all duration-300 hover:scale-105 hover:grayscale"
          />
        </div>
      </div>

      {/* Third image - hidden on mobile */}
      <div className="hidden lg:block aspect-h-5 aspect-w-4 lg:overflow-hidden lg:rounded-2xl">
        <Image
          alt={attraction.attractionName}
          src={attraction.images[2].url}
          layout="fill"
          objectFit="cover"
          className="object-cover transition-all duration-300 hover:scale-105 hover:grayscale"
        />
      </div>
    </div>
  );
}
